/**
 * Web Worker: decodes, resizes and encodes picked images off the main thread,
 * so the page (and its progress spinner) stays smooth while a batch of large
 * photos is processed. Loaded by optimize.ts.
 */
import type { ImageLimits } from "@/lib/inspiration-images/image-math";
import {
  offscreenCanvasKit,
  optimizeDecoded,
  type OptimizedImage,
  type OptimizeOptions,
} from "@/lib/inspiration-images/optimize-core";

export type OptimizeRequest = {
  id: number;
  file: File;
  limits: ImageLimits;
  options: OptimizeOptions;
};

export type OptimizeResponse =
  | { id: number; ok: true; result: OptimizedImage }
  | { id: number; ok: false; message: string }
  /** The worker can't do this one (no OffscreenCanvas, or can't decode). */
  | { id: number; ok: false; fallback: true };

// The project's TS config has DOM types only; this is the worker's scope.
const scope = self as unknown as {
  onmessage: ((event: MessageEvent<OptimizeRequest>) => void) | null;
  postMessage: (message: OptimizeResponse) => void;
};

scope.onmessage = async ({ data: { id, file, limits, options } }) => {
  if (
    typeof OffscreenCanvas === "undefined" ||
    typeof createImageBitmap !== "function"
  ) {
    scope.postMessage({ id, ok: false, fallback: true });
    return;
  }

  let bitmap: ImageBitmap;
  try {
    // EXIF rotation applied, so phone photos aren't sideways.
    bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    // The main thread can still try an <img> decode.
    scope.postMessage({ id, ok: false, fallback: true });
    return;
  }

  try {
    const result = await optimizeDecoded(
      file,
      {
        source: bitmap,
        width: bitmap.width,
        height: bitmap.height,
        release: () => bitmap.close(),
      },
      limits,
      offscreenCanvasKit,
      options,
    );
    scope.postMessage({ id, ok: true, result });
  } catch (error) {
    scope.postMessage({
      id,
      ok: false,
      message:
        error instanceof Error ? error.message : "This image could not be used",
    });
  } finally {
    bitmap.close();
  }
};
