import { createPublicClient } from "@/lib/supabase/public-browser";

/**
 * Uploads a file from the browser to a one-time signed upload URL minted by
 * a server action (auth cookies are httpOnly, so the browser never uploads
 * as the user; the token authorizes this one object). Resolves to an error
 * message, or null on success.
 */
export async function uploadToSignedPath({
  bucket,
  path,
  token,
  file,
  contentType,
  cacheControl = "31536000",
}: {
  bucket: string;
  path: string;
  token: string;
  file: Blob;
  contentType: string;
  /** Seconds, as a string. Default: a year (paths are never reused). */
  cacheControl?: string;
}): Promise<string | null> {
  const { error } = await createPublicClient()
    .storage.from(bucket)
    .uploadToSignedUrl(path, token, file, { contentType, cacheControl });
  return error ? `Image upload failed: ${error.message}` : null;
}
