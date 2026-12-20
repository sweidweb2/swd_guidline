import { buildZip, type ZipEntry } from "@/lib/backup/zip";
import type { ZipRequest, ZipResponse } from "@/lib/backup/zip.worker";

/** The worker couldn't start; nothing was handed to it yet. */
class WorkerUnavailable extends Error {}

const START_TIMEOUT_MS = 10_000;

function zipInWorker(entries: ZipEntry[], modifiedAt: Date): Promise<Blob> {
  return new Promise((resolve, reject) => {
    let worker: Worker;
    try {
      worker = new Worker(new URL("./zip.worker.ts", import.meta.url), {
        type: "module",
      });
    } catch {
      reject(new WorkerUnavailable());
      return;
    }
    let started = false;
    // A worker that never starts (blocked, offline chunk) → build it here.
    const startTimeout = window.setTimeout(() => {
      if (started) return;
      worker.terminate();
      reject(new WorkerUnavailable());
    }, START_TIMEOUT_MS);

    worker.onmessage = ({ data }: MessageEvent<ZipResponse>) => {
      if ("ready" in data) {
        window.clearTimeout(startTimeout);
        started = true;
        // Hand the file bytes over instead of copying them (each buffer
        // once, and only when the view covers all of it).
        const transfer = new Set<ArrayBuffer>();
        for (const { data: bytes } of entries) {
          if (
            bytes.byteOffset === 0 &&
            bytes.byteLength === bytes.buffer.byteLength
          ) {
            transfer.add(bytes.buffer);
          }
        }
        const request: ZipRequest = {
          entries,
          modifiedAt: modifiedAt.getTime(),
        };
        worker.postMessage(request, [...transfer]);
        return;
      }
      worker.terminate();
      if (data.ok) resolve(data.blob);
      else reject(new Error(data.message));
    };
    worker.onerror = () => {
      window.clearTimeout(startTimeout);
      worker.terminate();
      // Before "ready" the files are still here, so the page can build the
      // zip itself; after it they were moved, so this is a real failure.
      reject(
        started
          ? new Error("Building the zip failed. Please try again.")
          : new WorkerUnavailable(),
      );
    };
  });
}

/**
 * Builds the zip in a Web Worker so the page stays responsive; falls back to
 * building it here where the worker can't start. The entries' bytes are
 * moved to the worker: don't use them after calling this.
 */
export async function buildZipOffMainThread(
  entries: ZipEntry[],
  modifiedAt: Date,
): Promise<Blob> {
  if (typeof Worker === "undefined") return buildZip(entries, modifiedAt);
  try {
    return await zipInWorker(entries, modifiedAt);
  } catch (error) {
    if (error instanceof WorkerUnavailable)
      return buildZip(entries, modifiedAt);
    throw error;
  }
}
