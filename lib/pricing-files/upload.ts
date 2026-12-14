import { PRICING_FILES_BUCKET } from "@/constants/pricing-files";

export class UploadAbortedError extends Error {
  constructor() {
    super("Upload cancelled");
    this.name = "UploadAbortedError";
  }
}

/**
 * Uploads a file to a one-time signed Storage URL (from
 * `createPricingFileUpload`) with XHR, so the UI gets real byte progress —
 * `fetch` has no upload progress. Same request `uploadToSignedUrl` sends.
 */
export function uploadToSignedUrlWithProgress({
  path,
  token,
  file,
  contentType,
  onProgress,
  signal,
}: {
  path: string;
  token: string;
  file: File;
  contentType: string;
  /** 0–1 */
  onProgress: (fraction: number) => void;
  signal?: AbortSignal;
}): Promise<void> {
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
  const url = new URL(
    `${base}/storage/v1/object/upload/sign/${PRICING_FILES_BUCKET}/${path}`,
  );
  url.searchParams.set("token", token);

  // The part's type is what Storage checks against the bucket allow-list,
  // so set it from the extension (browsers leave .md etc. empty).
  const body = new FormData();
  body.append("cacheControl", "3600");
  body.append("", new Blob([file], { type: contentType }), file.name);

  return new Promise((resolve, reject) => {
    if (signal?.aborted) return reject(new UploadAbortedError());
    const xhr = new XMLHttpRequest();
    xhr.open("PUT", url.toString());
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
      let message = "Upload failed";
      try {
        const json = JSON.parse(xhr.responseText) as { message?: string };
        if (json.message) message = json.message;
      } catch {
        // not JSON
      }
      reject(new Error(message));
    };
    xhr.onerror = () => reject(new Error("Network error during upload"));
    xhr.onabort = () => reject(new UploadAbortedError());
    signal?.addEventListener("abort", () => xhr.abort(), { once: true });
    xhr.send(body);
  });
}
