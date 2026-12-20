import "server-only";

import { coverThumbPath } from "@/lib/storage/cover-thumbs";
import { removeObjects, type Supabase } from "@/lib/storage/objects";
import { forgetSignedPaths, signPaths } from "@/lib/storage/signed-urls";
import { createClient } from "@/lib/supabase/server";

/*
 * Server side of cover images (pricings, researches): an optimized webp/jpg
 * uploaded by the browser to a one-time signed URL, plus an optional card
 * thumbnail next to it (see cover-thumbs.ts). The browser half is
 * lib/storage/cover-upload.ts.
 */

type ErrorResult = { status: "error"; message: string };

/** Where a feature keeps its covers and what it accepts. */
export type CoverStore = {
  bucket: string;
  /** Top folder: covers live at <folder>/<user id>/<uuid>.<ext>. */
  folder: string;
  /** Largest optimized upload accepted. */
  maxBytes: number;
  /** Extensions the bucket accepts for this folder. */
  exts: readonly string[];
  /** The path rule the table's check constraint enforces too. */
  isOwnPath: (path: unknown, userId: string) => boolean;
  /** Log prefix, e.g. "actions.pricings.cover". */
  context: string;
};

const COVER_TYPES = new Set(["image/webp", "image/jpeg"]);

/**
 * Signed URLs for covers in a private bucket, in one request (missing ones
 * are skipped) and reused across requests so the browser can cache them.
 * With `thumbs`, each cover path maps to its thumbnail's URL when it has
 * one (cards), else to the cover's own.
 */
export async function signCoverUrls(
  supabase: Supabase,
  {
    bucket,
    ttlSeconds,
    context,
  }: { bucket: string; ttlSeconds: number; context: string },
  paths: (string | null)[],
  { thumbs = false }: { thumbs?: boolean } = {},
): Promise<Map<string, string>> {
  const covers = paths.filter((p): p is string => !!p);
  const urls = await signPaths(
    supabase,
    bucket,
    thumbs ? [...covers, ...covers.map(coverThumbPath)] : covers,
    ttlSeconds,
    context,
  );
  if (!thumbs) return urls;
  const result = new Map<string, string>();
  for (const path of covers) {
    const url = urls.get(coverThumbPath(path)) ?? urls.get(path);
    if (url) result.set(path, url);
  }
  return result;
}

/** Removes a cover and its thumbnail (when it has one). */
export async function removeCover(
  supabase: Supabase,
  store: CoverStore,
  path: string,
): Promise<void> {
  const paths = [path, coverThumbPath(path)];
  forgetSignedPaths(store.bucket, paths);
  await removeObjects(supabase, store.bucket, paths, `${store.context}.remove`);
}

/**
 * Checks a cover path before saving it: the user's own folder, the object
 * really exists, and it's a small webp/jpg (the browser optimizes it, but
 * nothing from the browser is trusted). A disallowed upload is deleted.
 */
export async function checkCover(
  supabase: Supabase,
  store: CoverStore,
  userId: string,
  cover: unknown,
): Promise<
  { ok: true; path: string | null } | { ok: false; result: ErrorResult }
> {
  if (cover === null || cover === undefined) return { ok: true, path: null };
  const fail = (message: string) =>
    ({ ok: false, result: { status: "error", message } }) as const;
  if (!store.isOwnPath(cover, userId)) return fail("Invalid cover image");

  const path = cover as string;
  const { data, error } = await supabase.storage.from(store.bucket).info(path);
  if (error || !data) return fail("The cover image was not found");

  const size = Number(data.size ?? 0);
  const type = String(data.contentType ?? "");
  if (size <= 0 || size > store.maxBytes || !COVER_TYPES.has(type)) {
    await removeCover(supabase, store, path);
    return fail("The cover image is not allowed");
  }
  return { ok: true, path };
}

/**
 * Step 1 of a cover upload: one-time signed URLs for
 * <folder>/<user>/<uuid>.<ext> and its card thumbnail next to it. The
 * browser optimizes the image, uploads both, then saves the record with the
 * returned path.
 */
export async function signCoverUpload(
  store: CoverStore,
  userId: string,
  ext: string,
): Promise<
  | {
      status: "success";
      path: string;
      token: string;
      thumbPath: string;
      thumbToken: string;
    }
  | ErrorResult
  | { status: "validation_error"; message: string }
> {
  if (!store.exts.includes(ext)) {
    return { status: "validation_error", message: "Use a WebP or JPG image" };
  }

  const path = `${store.folder}/${userId}/${crypto.randomUUID()}.${ext}`;
  const supabase = await createClient();
  const bucket = supabase.storage.from(store.bucket);
  const [cover, thumb] = await Promise.all([
    bucket.createSignedUploadUrl(path),
    bucket.createSignedUploadUrl(coverThumbPath(path)),
  ]);
  if (cover.error || !cover.data || thumb.error || !thumb.data) {
    console.error(`[${store.context}.sign]`, cover.error ?? thumb.error);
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
