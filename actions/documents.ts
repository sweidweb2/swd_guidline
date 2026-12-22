"use server";

import { revalidatePath } from "next/cache";

import {
  DOCUMENT_LIMITS,
  DOCUMENT_TYPES,
  DOCUMENT_URL_TTL_SECONDS,
  DOCUMENTS_BUCKET,
  DOCUMENTS_FOLDER,
  isDocumentExt,
} from "@/constants/documents";
import { fileExtension } from "@/constants/pricing-files";
import { publicPath } from "@/constants/routes";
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
  documentIdSchema,
  documentPathSchema,
  documentSchema,
  documentUpdateSchema,
  documentUploadSchema,
  type DocumentInput,
  type DocumentUpdateInput,
  type DocumentUploadInput,
} from "@/validations/document";

type Failure = Exclude<ActionResult, { status: "success" }>;

const NOT_FOUND = "That document no longer exists";

function removeDocument(supabase: Supabase, path: string) {
  return removeObjects(
    supabase,
    DOCUMENTS_BUCKET,
    [path],
    "actions.documents.remove",
  );
}

function revalidateDocuments() {
  revalidatePath(publicPath("media/documents"));
  revalidatePath(publicPath("media"));
}

/**
 * Step 1 of an upload: checks the file, then returns a one-time signed upload
 * URL. The browser uploads straight to Storage with it (so it can show
 * progress) and then calls `createDocument`.
 */
export async function createDocumentUpload(
  input: DocumentUploadInput,
): Promise<
  | { status: "success"; path: string; token: string; contentType: string }
  | Failure
> {
  const auth = await requireAdminUser();
  if (!auth.ok) return auth.result;

  const parsed = parseInput(documentUploadSchema, input, "Invalid file");
  if (!parsed.ok) return parsed.result;
  const ext = fileExtension(parsed.data.name);
  if (!isDocumentExt(ext)) return actionError("File type not allowed");

  const supabase = await createClient();
  // Checked here too, so a full page refuses before the file is uploaded.
  const { count, error: countError } = await supabase
    .from("documents_resources")
    .select("id", { count: "exact", head: true });
  if (countError) return internalError("actions.documents.count", countError);
  if ((count ?? 0) >= DOCUMENT_LIMITS.maxDocuments) {
    return actionError(
      `You can have at most ${DOCUMENT_LIMITS.maxDocuments} documents`,
    );
  }

  const { data, error } = await supabase.storage
    .from(DOCUMENTS_BUCKET)
    .createSignedUploadUrl(`${DOCUMENTS_FOLDER}/${crypto.randomUUID()}.${ext}`);
  if (error || !data) {
    return internalError(
      "actions.documents.sign-upload",
      error,
      "Upload is not allowed",
    );
  }
  return {
    status: "success",
    path: data.path,
    token: data.token,
    contentType: DOCUMENT_TYPES[ext],
  };
}

/**
 * Step 2: the object is in Storage — save its row. The size comes from
 * Storage, not the browser. When the database refuses the row, the object is
 * removed again.
 */
export async function createDocument(
  input: DocumentInput,
): Promise<ActionResult> {
  const auth = await requireAdminUser();
  if (!auth.ok) return auth.result;

  const parsed = parseInput(documentSchema, input, "Invalid document");
  if (!parsed.ok) return parsed.result;
  const { category, name, path } = parsed.data;

  const supabase = await createClient();
  const { data: info, error: infoError } = await supabase.storage
    .from(DOCUMENTS_BUCKET)
    .info(path);
  if (infoError || !info) return actionError("The upload was not found");

  const { error } = await supabase.from("documents_resources").insert({
    category,
    name: withStoredExtension(name, path),
    path,
    size: Number(info.size ?? 0),
  });
  if (error) {
    // 23505: another row already uses this object, so it must stay. Any
    // other refusal: no row uses it, remove it. A network failure may have
    // committed: keep it (discardDocumentUpload checks for a row first).
    if (isDbRejection(error) && error.code !== "23505") {
      await removeDocument(supabase, path);
    }
    return internalError("actions.documents.create", error);
  }

  revalidateDocuments();
  return { status: "success" };
}

/** Removes an upload that never got a row (cancelled / failed). */
export async function discardDocumentUpload(path: string): Promise<void> {
  const auth = await requireAdminUser();
  if (!auth.ok) return;
  const parsed = documentPathSchema.safeParse(path);
  if (!parsed.success) return;

  const supabase = await createClient();
  // Never delete a file that has a row (or when that can't be checked).
  const { data, error } = await supabase
    .from("documents_resources")
    .select("id")
    .eq("path", parsed.data)
    .maybeSingle();
  if (error) {
    console.error("[actions.documents.discard]", error);
    return;
  }
  if (!data) await removeDocument(supabase, parsed.data);
}

/** Changes a document's name and category; the file stays the same. */
export async function updateDocument(
  id: string,
  input: DocumentUpdateInput,
): Promise<ActionResult> {
  const auth = await requireAdminUser();
  if (!auth.ok) return auth.result;

  const parsedId = parseInput(documentIdSchema, id, "Invalid document");
  if (!parsedId.ok) return parsedId.result;
  const parsed = parseInput(documentUpdateSchema, input, "Invalid document");
  if (!parsed.ok) return parsed.result;

  const supabase = await createClient();
  const { data: current, error: readError } = await supabase
    .from("documents_resources")
    .select("path")
    .eq("id", parsedId.data)
    .maybeSingle();
  if (readError) return internalError("actions.documents.update", readError);
  if (!current) return actionError(NOT_FOUND);

  const { data, error } = await supabase
    .from("documents_resources")
    .update({
      category: parsed.data.category,
      name: withStoredExtension(parsed.data.name, current.path),
    })
    .eq("id", parsedId.data)
    .select("id")
    .maybeSingle();
  if (error) return internalError("actions.documents.update", error);
  if (!data) return actionError(NOT_FOUND);

  revalidateDocuments();
  return { status: "success" };
}

export async function deleteDocument(id: string): Promise<ActionResult> {
  const auth = await requireAdminUser();
  if (!auth.ok) return auth.result;

  const parsedId = parseInput(documentIdSchema, id, "Invalid document");
  if (!parsedId.ok) return parsedId.result;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("documents_resources")
    .delete()
    .eq("id", parsedId.data)
    .select("path")
    .maybeSingle();
  if (error) return internalError("actions.documents.delete", error);
  if (!data) return actionError(NOT_FOUND);

  await removeDocument(supabase, data.path);
  revalidateDocuments();
  return { status: "success" };
}

/** Short-lived open / download link (the bucket is private). */
export async function getDocumentUrl(
  id: string,
  mode: "open" | "download",
): Promise<{ status: "success"; url: string } | Failure> {
  const auth = await requireAdminUser();
  if (!auth.ok) return auth.result;

  const parsedId = parseInput(documentIdSchema, id, "Invalid document");
  if (!parsedId.ok) return parsedId.result;

  const supabase = await createClient();
  const { data: doc, error } = await supabase
    .from("documents_resources")
    .select("name, path")
    .eq("id", parsedId.data)
    .maybeSingle();
  if (error) return internalError("actions.documents.url", error);
  if (!doc) return actionError(NOT_FOUND);

  const { data, error: signError } = await supabase.storage
    .from(DOCUMENTS_BUCKET)
    .createSignedUrl(
      doc.path,
      DOCUMENT_URL_TTL_SECONDS,
      mode === "download" ? { download: doc.name } : undefined,
    );
  if (signError || !data) {
    return internalError(
      "actions.documents.sign-url",
      signError,
      "The document could not be opened",
    );
  }
  return { status: "success", url: data.signedUrl };
}
