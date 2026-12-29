"use server";

import { revalidatePath } from "next/cache";

import { isDocumentExt } from "@/constants/documents";
import { fileExtension } from "@/constants/pricing-files";
import {
  RESEARCH_DOCUMENT_LIMITS,
  RESEARCH_DOCUMENT_TYPES,
  RESEARCH_DOCUMENT_URL_TTL_SECONDS,
  RESEARCH_DOCUMENT_VIEW_TTL_SECONDS,
  RESEARCH_DOCUMENTS_BUCKET,
  RESEARCH_DOCUMENTS_FOLDER,
} from "@/constants/research-documents";
import { researchPath } from "@/constants/routes";
import {
  actionError,
  internalError,
  isDbRejection,
  parseInput,
  requireAdminUser,
  type ActionResult,
} from "@/actions/_shared";
import { withStoredExtension } from "@/lib/documents/file-name";
import { removeObjects, type Supabase } from "@/lib/storage/objects";
import { createClient } from "@/lib/supabase/server";
import {
  isResearchDocumentPath,
  researchDocumentIdSchema,
  researchDocumentNameSchema,
  researchDocumentSchema,
  researchDocumentUploadSchema,
  type ResearchDocumentInput,
  type ResearchDocumentUploadInput,
} from "@/validations/research-document";

type Failure = Exclude<ActionResult, { status: "success" }>;

const NOT_FOUND = "That document no longer exists";

function removeDocument(supabase: Supabase, path: string) {
  return removeObjects(
    supabase,
    RESEARCH_DOCUMENTS_BUCKET,
    [path],
    "actions.research-documents.remove",
  );
}

/**
 * Step 1 of an upload: checks the file and the research, then returns a
 * one-time signed upload URL. The browser uploads straight to Storage with it
 * (so it can show progress) and then calls `createResearchDocument`.
 */
export async function createResearchDocumentUpload(
  input: ResearchDocumentUploadInput,
): Promise<
  | { status: "success"; path: string; token: string; contentType: string }
  | Failure
> {
  const auth = await requireAdminUser();
  if (!auth.ok) return auth.result;
  const { user } = auth;

  const parsed = parseInput(
    researchDocumentUploadSchema,
    input,
    "Invalid file",
  );
  if (!parsed.ok) return parsed.result;
  const { researchId, name } = parsed.data;
  const ext = fileExtension(name);
  if (!isDocumentExt(ext)) return actionError("File type not allowed");

  const supabase = await createClient();
  const [research, existing] = await Promise.all([
    supabase
      .from("researches")
      .select("id")
      .eq("id", researchId)
      .eq("user_id", user.id)
      .maybeSingle(),
    // Checked here too, so a full research refuses before the upload.
    supabase
      .from("research_documents")
      .select("id", { count: "exact", head: true })
      .eq("research_id", researchId)
      .eq("user_id", user.id),
  ]);
  const error = research.error ?? existing.error;
  if (error) return internalError("actions.research-documents.prepare", error);
  if (!research.data) return actionError("Research not found");
  if ((existing.count ?? 0) >= RESEARCH_DOCUMENT_LIMITS.maxFiles) {
    return actionError(
      `A research can have at most ${RESEARCH_DOCUMENT_LIMITS.maxFiles} documents`,
    );
  }

  const { data, error: signError } = await supabase.storage
    .from(RESEARCH_DOCUMENTS_BUCKET)
    .createSignedUploadUrl(
      `${RESEARCH_DOCUMENTS_FOLDER}/${user.id}/${researchId}/${crypto.randomUUID()}.${ext}`,
    );
  if (signError || !data) {
    return internalError(
      "actions.research-documents.sign-upload",
      signError,
      "Upload is not allowed",
    );
  }
  return {
    status: "success",
    path: data.path,
    token: data.token,
    contentType: RESEARCH_DOCUMENT_TYPES[ext],
  };
}

/**
 * Step 2: the object is in Storage — save its row. The size comes from
 * Storage, not the browser. When the database refuses the row, the object is
 * removed again.
 */
export async function createResearchDocument(
  input: ResearchDocumentInput,
): Promise<ActionResult> {
  const auth = await requireAdminUser();
  if (!auth.ok) return auth.result;

  const parsed = parseInput(researchDocumentSchema, input, "Invalid document");
  if (!parsed.ok) return parsed.result;
  const { researchId, name, path } = parsed.data;
  if (!isResearchDocumentPath(path, auth.user.id, researchId)) {
    return actionError("Invalid upload");
  }

  const supabase = await createClient();
  const { data: info, error: infoError } = await supabase.storage
    .from(RESEARCH_DOCUMENTS_BUCKET)
    .info(path);
  if (infoError || !info) return actionError("The upload was not found");

  const { error } = await supabase.from("research_documents").insert({
    research_id: researchId,
    name: withStoredExtension(name, path),
    path,
    size: Number(info.size ?? 0),
  });
  if (error) {
    // 23505: a row already uses this object, so it must stay. Any other
    // refusal: no row uses it, remove it. A network failure may have
    // committed: keep it (discardResearchDocumentUpload checks first).
    if (isDbRejection(error) && error.code !== "23505") {
      await removeDocument(supabase, path);
    }
    return internalError("actions.research-documents.create", error);
  }

  revalidatePath(researchPath(researchId));
  return { status: "success" };
}

/** Removes an upload that never got a row (cancelled / failed). */
export async function discardResearchDocumentUpload(input: {
  researchId: string;
  path: string;
}): Promise<void> {
  const auth = await requireAdminUser();
  if (!auth.ok) return;
  const { researchId, path } = input;
  if (
    typeof path !== "string" ||
    !isResearchDocumentPath(path, auth.user.id, researchId)
  ) {
    return;
  }

  const supabase = await createClient();
  // Never delete a file that has a row (or when that can't be checked).
  const { data, error } = await supabase
    .from("research_documents")
    .select("id")
    .eq("path", path)
    .maybeSingle();
  if (error) {
    console.error("[actions.research-documents.discard]", error);
    return;
  }
  if (!data) await removeDocument(supabase, path);
}

export async function renameResearchDocument(
  id: string,
  name: string,
): Promise<ActionResult> {
  const auth = await requireAdminUser();
  if (!auth.ok) return auth.result;
  const { user } = auth;

  const parsedId = parseInput(researchDocumentIdSchema, id, NOT_FOUND);
  if (!parsedId.ok) return parsedId.result;
  const parsed = parseInput(
    researchDocumentNameSchema,
    name,
    "Invalid file name",
  );
  if (!parsed.ok) return parsed.result;

  const supabase = await createClient();
  const { data: current, error: readError } = await supabase
    .from("research_documents")
    .select("path")
    .eq("id", parsedId.data)
    .eq("user_id", user.id)
    .maybeSingle();
  if (readError) {
    return internalError("actions.research-documents.rename", readError);
  }
  if (!current) return actionError(NOT_FOUND);

  const { data, error } = await supabase
    .from("research_documents")
    .update({ name: withStoredExtension(parsed.data, current.path) })
    .eq("id", parsedId.data)
    .eq("user_id", user.id)
    .select("research_id")
    .maybeSingle();
  if (error) return internalError("actions.research-documents.rename", error);
  if (!data) return actionError(NOT_FOUND);

  revalidatePath(researchPath(data.research_id));
  return { status: "success" };
}

export async function deleteResearchDocument(
  id: string,
): Promise<ActionResult> {
  const auth = await requireAdminUser();
  if (!auth.ok) return auth.result;

  const parsedId = parseInput(researchDocumentIdSchema, id, NOT_FOUND);
  if (!parsedId.ok) return parsedId.result;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("research_documents")
    .delete()
    .eq("id", parsedId.data)
    .eq("user_id", auth.user.id)
    .select("research_id, path")
    .maybeSingle();
  if (error) return internalError("actions.research-documents.delete", error);
  if (!data) return actionError(NOT_FOUND);

  await removeDocument(supabase, data.path);
  revalidatePath(researchPath(data.research_id));
  return { status: "success" };
}

/** Short-lived link to view, open or download (the bucket is private). */
export async function getResearchDocumentUrl(
  id: string,
  mode: "view" | "open" | "download",
): Promise<{ status: "success"; url: string } | Failure> {
  const auth = await requireAdminUser();
  if (!auth.ok) return auth.result;

  const parsedId = parseInput(researchDocumentIdSchema, id, NOT_FOUND);
  if (!parsedId.ok) return parsedId.result;

  const supabase = await createClient();
  const { data: doc, error } = await supabase
    .from("research_documents")
    .select("name, path")
    .eq("id", parsedId.data)
    .eq("user_id", auth.user.id)
    .maybeSingle();
  if (error) return internalError("actions.research-documents.url", error);
  if (!doc) return actionError(NOT_FOUND);

  const { data, error: signError } = await supabase.storage
    .from(RESEARCH_DOCUMENTS_BUCKET)
    .createSignedUrl(
      doc.path,
      mode === "view"
        ? RESEARCH_DOCUMENT_VIEW_TTL_SECONDS
        : RESEARCH_DOCUMENT_URL_TTL_SECONDS,
      mode === "download" ? { download: doc.name } : undefined,
    );
  if (signError || !data) {
    return internalError(
      "actions.research-documents.sign-url",
      signError,
      "The document could not be opened",
    );
  }
  return { status: "success", url: data.signedUrl };
}
