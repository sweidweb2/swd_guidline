/**
 * Web Worker: builds the images backup zip (a checksum over every byte of
 * every file) off the main thread, so a full board doesn't freeze the tab.
 * Loaded by zip-in-worker.ts.
 */
import { buildZip, type ZipEntry } from "@/lib/backup/zip";

export type ZipRequest = { entries: ZipEntry[]; modifiedAt: number };
export type ZipResponse =
  /** Sent once on start: the page only hands its files over after this. */
  { ready: true } | { ok: true; blob: Blob } | { ok: false; message: string };

// The project's TS config has DOM types only; this is the worker's scope.
const scope = self as unknown as {
  onmessage: ((event: MessageEvent<ZipRequest>) => void) | null;
  postMessage: (message: ZipResponse) => void;
};

scope.onmessage = ({ data }) => {
  try {
    scope.postMessage({
      ok: true,
      blob: buildZip(data.entries, new Date(data.modifiedAt)),
    });
  } catch (error) {
    scope.postMessage({
      ok: false,
      message:
        error instanceof Error ? error.message : "Could not build the zip",
    });
  }
};

scope.postMessage({ ready: true });
