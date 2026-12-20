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
import { publicPath, researchPath } from "@/constants/routes";
import {
  internalError,
  requireAdminUser,
  validationError,
} from "@/actions/_shared";
import { autoTitle, markdownToPlain } from "@/lib/researches/text";
import { richTextToPlain } from "@/lib/rich-text/plain-text";
import { isRichTextEmpty, sanitizeRichText } from "@/lib/rich-text/sanitize";
import { coverThumbPath } from "@/lib/storage/cover-thumbs";
import { forgetSignedPaths } from "@/lib/storage/signed-urls";
import { createClient } from "@/lib/supabase/server";
import {
  isOwnResearchImagePath,
  researchFormSchema,
  researchIdSchema,
  type ResearchFormInput,
} from "@/validations/research";

export type ResearchActionResult =
  | { status: "success"; id: string }
  | { status: "error"; message: string }
  | { status: "validation_error"; message: string };

type Failure = Exclude<ResearchActionResult, { status: "success" }>;
type Supabase = Awaited<ReturnType<typeof createClient>>;

const NOT_FOUND: Failure = { status: "error", message: "Research not found" };

function revalidateResearches(id?: string) {
  revalidatePath(publicPath("researches"));
  if (id) revalidatePath(researchPath(id));
}

const IMAGE_TYPES = new Set(["image/webp", "image/jpeg"]);

/** Removes a cover and its thumbnail (when it has one). */
async function removeImage(supabase: Supabase, path: string) {
  const paths = [path, coverThumbPath(path)];
  forgetSignedPaths(RESEARCH_IMAGES_BUCKET, paths);
  const { error } = await supabase.storage
    .from(RESEARCH_IMAGES_BUCKET)
    .remove(paths);
  if (error) console.error("[actions.researches.image.remove]", error);
}

/**
 * Checks a cover path before saving it: the user's own folder, the object
 * really exists, and it's a small webp/jpg (the browser optimizes it, but
 * nothing from the browser is trusted).
 */
async function checkImage(
  supabase: Supabase,
  userId: string,
  image: unknown,
): Promise<{ ok: true; path: string | null } | { ok: false; result: Failure }> {
  if (image === null || image === undefined) return { ok: true, path: null };
  if (!isOwnResearchImagePath(image, userId)) {
    return {
      ok: false,
      result: { status: "error", message: "Invalid cover image" },
    };
  }
  const path = image as string;
  const { data, error } = await supabase.storage
    .from(RESEARCH_IMAGES_BUCKET)
    .info(path);
  if (error || !data) {
    return {
      ok: false,
      result: { status: "error", message: "The cover image was not found" },
    };
  }
  const size = Number(data.size ?? 0);
  const type = String(data.contentType ?? "");
  if (
    size <= 0 ||
    size > RESEARCH_IMAGE_LIMITS.uploadMaxBytes ||
    !IMAGE_TYPES.has(type)
  ) {
    await removeImage(supabase, path);
    return {
      ok: false,
      result: { status: "error", message: "The cover image is not allowed" },
    };
  }
  return { ok: true, path };
}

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

/**
 * Step 1 of a cover upload: one-time signed URLs for
 * researches/<user>/<uuid>.<ext> and its card thumbnail next to it. The
 * browser optimizes the image, uploads both, then saves the research with
 * the returned path.
 */
export async function createResearchImageUpload(ext: ResearchImageExt): Promise<
  | {
      status: "success";
      path: string;
      token: string;
      thumbPath: string;
      thumbToken: string;
    }
  | Failure
> {
  const auth = await requireAdminUser();
  if (!auth.ok) return auth.result;
  const { user } = auth;
  if (!(RESEARCH_IMAGE_EXTS as readonly string[]).includes(ext)) {
    return { status: "validation_error", message: "Use a WebP or JPG image" };
  }

  const path = `${RESEARCH_IMAGES_FOLDER}/${user.id}/${crypto.randomUUID()}.${ext}`;
  const supabase = await createClient();
  const bucket = supabase.storage.from(RESEARCH_IMAGES_BUCKET);
  const [cover, thumb] = await Promise.all([
    bucket.createSignedUploadUrl(path),
    bucket.createSignedUploadUrl(coverThumbPath(path)),
  ]);
  if (cover.error || !cover.data || thumb.error || !thumb.data) {
    console.error(
      "[actions.researches.image.sign]",
      cover.error ?? thumb.error,
    );
    return { status: "error", message: "Upload is not allowed" };
  }
  return {
    status: "success",
    path: cover.data.path,
    token: cover.data.token,
    thumbPath: thumb.data.path,
    thumbToken: thumb.data.token,
  };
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
  if (!data) await removeImage(supabase, path);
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
  const { count, error: countError } = await supabase
    .from("researches")
    .select("id", { count: "exact", head: true })
    .eq("user_id", user.id);
  if (countError) return internalError("actions.researches", countError);
  if ((count ?? 0) >= RESEARCH_LIMITS.maxResearches) {
    return {
      status: "error",
      message: `You can have at most ${RESEARCH_LIMITS.maxResearches} researches`,
    };
  }

  const image = await checkImage(supabase, user.id, imagePath);
  if (!image.ok) return image.result;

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
): Promise<ResearchActionResult> {
  const auth = await requireAdminUser();
  if (!auth.ok) return auth.result;
  const { user } = auth;

  const parsedId = researchIdSchema.safeParse(id);
  if (!parsedId.success) return NOT_FOUND;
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
      : await checkImage(supabase, user.id, imagePath);
  if (!image.ok) return image.result;

  const { data, error } = await supabase
    .from("researches")
    .update({ ...prepared.columns, image_path: image.path })
    .eq("id", parsedId.data)
    .eq("user_id", user.id)
    .select("id")
    .maybeSingle();
  if (error) return internalError("actions.researches", error);
  if (!data) return NOT_FOUND;

  // The old cover was replaced or removed: delete its file.
  if (current.image_path && current.image_path !== image.path) {
    await removeImage(supabase, current.image_path);
  }

  revalidateResearches(data.id);
  return { status: "success", id: data.id };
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
  const { user } = auth;

  const parsedId = researchIdSchema.safeParse(id);
  if (!parsedId.success) return NOT_FOUND;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("researches")
    .delete()
    .eq("id", parsedId.data)
    .eq("user_id", user.id)
    .select("id, image_path")
    .maybeSingle();
  if (error) return internalError("actions.researches", error);
  if (!data) return NOT_FOUND;

  if (data.image_path) await removeImage(supabase, data.image_path);
  revalidateResearches();
  return { status: "success", id: data.id };
}
