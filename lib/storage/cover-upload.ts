import { uploadToSignedPath } from "@/lib/storage/signed-upload";
import type { CoverState } from "@/types/cover";

/*
 * Browser side of cover images (pricings, researches). The server half
 * (signing, checks, cleanup) is lib/storage/covers.ts.
 */

type Failure = { status: "error" | "validation_error"; message: string };

/** What a `create…CoverUpload` server action returns. */
type CoverUploadTicket =
  | {
      status: "success";
      path: string;
      token: string;
      thumbPath: string;
      thumbToken: string;
    }
  | Failure;

/** Form state for a record's saved cover (or none). */
export function coverStateOf(
  path: string | null | undefined,
  url: string | null | undefined,
): CoverState {
  return path ? { kind: "existing", path, url: url ?? null } : { kind: "none" };
}

/** Uploads a new cover (and its thumbnail); returns its path. */
async function uploadCover(
  cover: Extract<CoverState, { kind: "new" }>,
  bucketId: string,
  createUpload: (ext: "webp" | "jpg") => Promise<CoverUploadTicket>,
): Promise<{ ok: true; path: string } | { ok: false; message: string }> {
  const upload = await createUpload(cover.ext);
  if (upload.status !== "success") {
    return { ok: false, message: upload.message };
  }
  const contentType = cover.mime;
  const [error] = await Promise.all([
    uploadToSignedPath({
      bucket: bucketId,
      path: upload.path,
      token: upload.token,
      file: cover.blob,
      contentType,
    }),
    // The card thumbnail is optional: without it cards show the cover.
    cover.thumb
      ? uploadToSignedPath({
          bucket: bucketId,
          path: upload.thumbPath,
          token: upload.thumbToken,
          file: cover.thumb,
          contentType,
        })
      : null,
  ]);
  if (error) return { ok: false, message: error };
  return { ok: true, path: upload.path };
}

/**
 * Saves a record with its cover: uploads a newly picked cover first, then
 * calls `save` with the cover path to store (the kept one, the new one, or
 * null). If the save fails, the new upload is discarded so no orphan file
 * is left behind.
 */
export async function saveWithCover<R extends { status: string }>({
  cover,
  bucket,
  createUpload,
  save,
  discard,
}: {
  cover: CoverState;
  bucket: string;
  createUpload: (ext: "webp" | "jpg") => Promise<CoverUploadTicket>;
  save: (coverPath: string | null) => Promise<R>;
  discard: (uploadedPath: string) => Promise<void>;
}): Promise<R | { status: "error"; message: string }> {
  if (cover.kind === "none") return save(null);
  if (cover.kind === "existing") return save(cover.path);

  const uploaded = await uploadCover(cover, bucket, createUpload);
  if (!uploaded.ok) return { status: "error", message: uploaded.message };
  const result = await save(uploaded.path);
  if (result.status !== "success") await discard(uploaded.path);
  return result;
}
