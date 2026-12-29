"use server";

import { revalidatePath } from "next/cache";

import {
  RESEARCH_IMAGE_EXTS,
  RESEARCH_IMAGE_LIMITS,
  RESEARCH_IMAGES_BUCKET,
  RESEARCH_IMAGES_FOLDER,
  RESEARCH_LIMITS,
  type ResearchImageExt,
} from "@/constants/researches";
import { RESEARCH_DOCUMENTS_BUCKET } from "@/constants/research-documents";
import { publicPath, researchPath } from "@/constants/routes";
import {
  internalError,
  requireAdminUser,
  STALE_MESSAGE,
  validationError,
} from "@/actions/_shared";
import { autoTitle, markdownToPlain } from "@/lib/researches/text";
import { richTextToPlain } from "@/lib/rich-text/plain-text";
import { isRichTextEmpty, sanitizeRichText } from "@/lib/rich-text/sanitize";
import {
  checkCover,
  removeCover,
  signCoverUpload,
  type CoverStore,
} from "@/lib/storage/covers";
import { removeObjects } from "@/lib/storage/objects";
import { createClient } from "@/lib/supabase/server";
import {
  isOwnResearchImagePath,
  researchFormSchema,
  researchIdSchema,
  type ResearchFormInput,
} from "@/validations/research";
import { updatedAtSchema } from "@/validations/version";

export type ResearchActionResult =
  /** `updatedAt`: the saved version (updates only). */
  | { status: "success"; id: string; updatedAt?: string }
  | { status: "error"; message: string }
  | { status: "validation_error"; message: string };

type Failure = Exclude<ResearchActionResult, { status: "success" }>;

const NOT_FOUND: Failure = { status: "error", message: "Research not found" };

function revalidateResearches(id?: string) {
  revalidatePath(publicPath("researches"));
  if (id) revalidatePath(researchPath(id));
}

const COVERS: CoverStore = {
  bucket: RESEARCH_IMAGES_BUCKET,
  folder: RESEARCH_IMAGES_FOLDER,
  maxBytes: RESEARCH_IMAGE_LIMITS.uploadMaxBytes,
  exts: RESEARCH_IMAGE_EXTS,
  isOwnPath: isOwnResearchImagePath,
  context: "actions.researches.image",
};

/**
 * Turns form input into the columns to save: sanitized HTML, its plain text
 * (for search and excerpts) and a title taken from the text when empty.
 */
function toColumns(input: ResearchFormInput):
  | {
      ok: true;
      columns: {
        title: string;
        category: string;
        body: string;
        body_text: string;
        markdown: string | null;
        is_ltr: boolean;
        speaker: string | null;
        references_html: string | null;
      };
    }
  | { ok: false; result: Failure } {
  const parsed = researchFormSchema.safeParse(input);
  if (!parsed.success)
    return { ok: false, result: validationError(parsed.error) };
  const { title, category, markdown, isLtr, speaker } = parsed.data;

  const body = isRichTextEmpty(parsed.data.body)
    ? ""
    : sanitizeRichText(parsed.data.body);
  const bodyText = body ? richTextToPlain(body) : "";
  const md = markdown.trim() ? markdown : null;
  const references = isRichTextEmpty(parsed.data.references)
    ? null
    : sanitizeRichText(parsed.data.references, { links: true });

  if (!bodyText && !md) {
    return {
      ok: false,
      result: {
        status: "validation_error",
        message: "Write the research text or add markdown",
      },
    };
  }
  if (
    body.length > RESEARCH_LIMITS.bodyMax ||
    bodyText.length > RESEARCH_LIMITS.bodyTextMax
  ) {
    return {
      ok: false,
      result: { status: "validation_error", message: "The text is too long" },
    };
  }
  if (references && references.length > RESEARCH_LIMITS.referencesMax) {
    return {
      ok: false,
      result: {
        status: "validation_error",
        message: "The references are too long",
      },
    };
  }

  const finalTitle = title || autoTitle(bodyText || markdownToPlain(md ?? ""));
  return {
    ok: true,
    columns: {
      title: finalTitle || "Untitled research",
      category,
      body,
      body_text: bodyText,
      markdown: md,
      is_ltr: isLtr,
      speaker: speaker || null,
      references_html: references,
    },
  };
}

/** Step 1 of a cover upload (see signCoverUpload). */
export async function createResearchImageUpload(ext: ResearchImageExt) {
  const auth = await requireAdminUser();
  if (!auth.ok) return auth.result;
  return signCoverUpload(COVERS, auth.user.id, ext);
}

/** Removes an uploaded cover that never got saved (save failed). */
export async function discardResearchImage(path: string): Promise<void> {
  const auth = await requireAdminUser();
  if (!auth.ok || !isOwnResearchImagePath(path, auth.user.id)) return;
  const supabase = await createClient();
  // Never delete a cover a research uses.
  const { data } = await supabase
    .from("researches")
    .select("id")
    .eq("image_path", path)
    .eq("user_id", auth.user.id)
    .maybeSingle();
  if (!data) await removeCover(supabase, COVERS, path);
}

export async function createResearch(
  input: ResearchFormInput,
  /** Path from createResearchImageUpload, or null. */
  imagePath: string | null = null,
): Promise<ResearchActionResult> {
  const auth = await requireAdminUser();
  if (!auth.ok) return auth.result;
  const { user } = auth;

  const prepared = toColumns(input);
  if (!prepared.ok) return prepared.result;

  const supabase = await createClient();
  const image = await checkCover(supabase, COVERS, user.id, imagePath);
  if (!image.ok) return image.result;

  // The research cap is enforced by the researches_enforce_limit trigger
  // (error 54000, whose message internalError passes through).
  // user_id defaults to auth.uid() in the database.
  const { data, error } = await supabase
    .from("researches")
    .insert({ ...prepared.columns, image_path: image.path })
    .select("id")
    .single();
  if (error) return internalError("actions.researches", error);

  revalidateResearches(data.id);
  return { status: "success", id: data.id };
}

export async function updateResearch(
  id: string,
  input: ResearchFormInput,
  /** The cover to keep or the new one's path; null removes it. */
  imagePath: string | null,
  /** `updatedAt` of the research the form loaded (see updatedAtSchema). */
  updatedAt: string,
): Promise<ResearchActionResult> {
  const auth = await requireAdminUser();
  if (!auth.ok) return auth.result;
  const { user } = auth;

  const parsedId = researchIdSchema.safeParse(id);
  if (!parsedId.success) return NOT_FOUND;
  const version = updatedAtSchema.safeParse(updatedAt);
  if (!version.success) return { status: "error", message: STALE_MESSAGE };
  const prepared = toColumns(input);
  if (!prepared.ok) return prepared.result;

  const supabase = await createClient();
  const { data: current, error: readError } = await supabase
    .from("researches")
    .select("image_path")
    .eq("id", parsedId.data)
    .eq("user_id", user.id)
    .maybeSingle();
  if (readError) return internalError("actions.researches", readError);
  if (!current) return NOT_FOUND;

  // Keeping the current cover needs no storage check.
  const image =
    imagePath !== null && imagePath === current.image_path
      ? ({ ok: true, path: imagePath } as const)
      : await checkCover(supabase, COVERS, user.id, imagePath);
  if (!image.ok) return image.result;

  // Applies only if nobody saved the research since the form loaded it
  // (updated_at) and its cover is still the one read above, so an edit made
  // elsewhere isn't overwritten and its new cover isn't deleted below.
  const update = supabase
    .from("researches")
    .update({ ...prepared.columns, image_path: image.path })
    .eq("id", parsedId.data)
    .eq("user_id", user.id)
    .eq("updated_at", version.data);
  const { data, error } = await (
    current.image_path === null
      ? update.is("image_path", null)
      : update.eq("image_path", current.image_path)
  )
    .select("id, updated_at")
    .maybeSingle();
  if (error) return internalError("actions.researches", error);
  if (!data) return { status: "error", message: STALE_MESSAGE };

  // The old cover was replaced or removed: delete its file.
  if (current.image_path && current.image_path !== image.path) {
    await removeCover(supabase, COVERS, current.image_path);
  }

  revalidateResearches(data.id);
  return { status: "success", id: data.id, updatedAt: data.updated_at };
}

export async function setResearchStarred(
  id: string,
  starred: boolean,
): Promise<ResearchActionResult> {
  const auth = await requireAdminUser();
  if (!auth.ok) return auth.result;
  const { user } = auth;

  const parsedId = researchIdSchema.safeParse(id);
  if (!parsedId.success || typeof starred !== "boolean") return NOT_FOUND;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("researches")
    .update({ is_starred: starred })
    .eq("id", parsedId.data)
    .eq("user_id", user.id)
    .select("id")
    .maybeSingle();
  if (error) return internalError("actions.researches", error);
  if (!data) return NOT_FOUND;

  revalidateResearches(data.id);
  return { status: "success", id: data.id };
}

export async function deleteResearch(
  id: string,
): Promise<ResearchActionResult> {
  const auth = await requireAdminUser();
  if (!auth.ok) return auth.result;

  const parsedId = researchIdSchema.safeParse(id);
  if (!parsedId.success) return NOT_FOUND;

  const supabase = await createClient();
  // One transaction (RPC): deletes the research and its documents' rows and
  // returns every path they used, so no row disappears without its file being
  // removed below (the owner check is inside the function).
  const { data: rows, error } = await supabase.rpc("delete_research", {
    p_id: parsedId.data,
  });
  if (error) return internalError("actions.researches", error);
  const deleted = rows?.[0];
  if (!deleted) return NOT_FOUND;

  if (deleted.deleted_image) {
    await removeCover(supabase, COVERS, deleted.deleted_image);
  }
  await removeObjects(
    supabase,
    RESEARCH_DOCUMENTS_BUCKET,
    deleted.deleted_paths ?? [],
    "actions.researches.documents",
  );
  revalidateResearches();
  return { status: "success", id: parsedId.data };
}
