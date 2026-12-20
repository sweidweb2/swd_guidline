export class UploadAbortedError extends Error {
  constructor() {
    super("Upload cancelled");
    this.name = "UploadAbortedError";
  }
}

/** The signed upload URL for a `createSignedUploadUrl` path + token. */
export function signedUploadUrl(
  bucket: string,
  path: string,
  token: string,
): string {
  const url = new URL(
    `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/upload/sign/${bucket}/${path}`,
  );
  url.searchParams.set("token", token);
  return url.toString();
}

/**
 * PUTs a file to a one-time Supabase signed upload URL with XHR, so the UI
 * gets real byte progress (`fetch`, and so `storage.uploadToSignedUrl`, has
 * no upload progress). Sends the same body and headers as
 * `uploadToSignedUrl`. Rejects with `UploadAbortedError` when cancelled.
 */
export function uploadWithProgress({
  signedUrl,
  file,
  fileName,
  contentType,
  cacheControl = "3600",
  onProgress,
  signal,
}: {
  signedUrl: string;
  file: Blob;
  fileName?: string;
  /**
   * The part's type is what Storage checks against the bucket allow-list;
   * set it when the browser may leave it empty (.md etc.).
   */
  contentType?: string;
  /** Seconds, as a string (Storage's `cacheControl` form field). */
  cacheControl?: string;
  /** 0 → 1 */
  onProgress: (fraction: number) => void;
  signal?: AbortSignal;
}): Promise<void> {
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";

  const body = new FormData();
  body.append("cacheControl", cacheControl);
  const part = contentType ? new Blob([file], { type: contentType }) : file;
  if (fileName) body.append("", part, fileName);
  else body.append("", part);

  return new Promise((resolve, reject) => {
    if (signal?.aborted) return reject(new UploadAbortedError());
    const xhr = new XMLHttpRequest();
    xhr.open("PUT", signedUrl);
    xhr.setRequestHeader("apikey", key);
    xhr.setRequestHeader("authorization", `Bearer ${key}`);
    xhr.setRequestHeader("x-upsert", "false");

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && event.total > 0) {
        onProgress(Math.min(1, event.loaded / event.total));
      }
    };
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        onProgress(1);
        resolve();
        return;
      }
      let message = `Upload failed (${xhr.status})`;
      try {
        const json = JSON.parse(xhr.responseText) as {
          message?: string;
          error?: string;
        };
        message = json.message ?? json.error ?? message;
      } catch {
        // Not JSON: keep the status message.
      }
      reject(new Error(message));
    };
    xhr.onerror = () => reject(new Error("Network error while uploading"));
    xhr.onabort = () => reject(new UploadAbortedError());
    signal?.addEventListener("abort", () => xhr.abort(), { once: true });
    xhr.send(body);
  });
}
