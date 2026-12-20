"use client";

import { INSPIRATION_IMAGE_LIMITS } from "@/constants/inspiration-images";
import type { ImageLimits } from "@/lib/inspiration-images/image-math";
import {
  domCanvasKit,
  optimizeDecoded,
  type Decoded,
  type OptimizedImage,
  type OptimizeOptions,
} from "@/lib/inspiration-images/optimize-core";
import type {
  OptimizeRequest,
  OptimizeResponse,
} from "@/lib/inspiration-images/optimize.worker";

export type { OptimizedImage, OptimizeOptions };

/* ── Worker (preferred) ─────────────────────────────────────────────── */

type Pending = {
  resolve: (result: OptimizedImage | null) => void;
  reject: (error: Error) => void;
};

let worker: Worker | null = null;
/** Set once the worker failed to start; everything then runs in the page. */
let workerBroken = false;
let nextId = 0;
const pending = new Map<number, Pending>();

function failAll() {
  workerBroken = true;
  worker?.terminate();
  worker = null;
  // null = "do it on the main thread instead".
  for (const p of pending.values()) p.resolve(null);
  pending.clear();
}

function getWorker(): Worker | null {
  if (workerBroken || typeof Worker === "undefined") return null;
  if (worker) return worker;
  try {
    worker = new Worker(new URL("./optimize.worker.ts", import.meta.url), {
      type: "module",
    });
  } catch {
    workerBroken = true;
    return null;
  }
  worker.onmessage = ({ data }: MessageEvent<OptimizeResponse>) => {
    const job = pending.get(data.id);
    if (!job) return;
    pending.delete(data.id);
    if (data.ok) job.resolve(data.result);
    else if ("fallback" in data) job.resolve(null);
    else job.reject(new Error(data.message));
  };
  worker.onerror = failAll;
  worker.onmessageerror = failAll;
  return worker;
}

/** Optimized in the worker, or null when this one must run in the page. */
function optimizeInWorker(
  file: File,
  limits: ImageLimits,
  options: OptimizeOptions,
): Promise<OptimizedImage | null> {
  const w = getWorker();
  if (!w) return Promise.resolve(null);
  const id = nextId++;
  return new Promise((resolve, reject) => {
    pending.set(id, { resolve, reject });
    const request: OptimizeRequest = {
      id,
      file,
      limits: { ...limits, qualities: [...limits.qualities] },
      options,
    };
    w.postMessage(request);
  });
}

/* ── Main-thread fallback ───────────────────────────────────────────── */

/** Decodes with EXIF rotation applied, so phone photos aren't sideways. */
async function decode(file: File): Promise<Decoded> {
  if (typeof createImageBitmap === "function") {
    try {
      const bitmap = await createImageBitmap(file, {
        imageOrientation: "from-image",
      });
      return {
        source: bitmap,
        width: bitmap.width,
        height: bitmap.height,
        release: () => bitmap.close(),
      };
    } catch {
      // Fall back to <img> (e.g. formats createImageBitmap can't read).
    }
  }
  const url = URL.createObjectURL(file);
  const img = new Image();
  img.src = url;
  try {
    await img.decode();
  } catch {
    URL.revokeObjectURL(url);
    throw new Error("This image could not be read");
  }
  return {
    source: img,
    width: img.naturalWidth,
    height: img.naturalHeight,
    release: () => URL.revokeObjectURL(url),
  };
}

async function optimizeInPage(
  file: File,
  limits: ImageLimits,
  options: OptimizeOptions,
): Promise<OptimizedImage> {
  const decoded = await decode(file);
  try {
    return await optimizeDecoded(file, decoded, limits, domCanvasKit, options);
  } finally {
    decoded.release();
  }
}

/**
 * Makes the upload: scales the longer side down to `limits.maxDimension`
 * (2560px by default, never up) and encodes high-quality WebP (0.9, lowered in
 * small steps only if needed to fit `limits.uploadMaxBytes`, 5 MB by default).
 * Browsers that can't encode WebP get JPEG on a white background.
 *
 * Runs in a Web Worker so the page never freezes while big photos are
 * processed; falls back to the main thread where the worker can't do it.
 */
export async function optimizeImage(
  file: File,
  limits: ImageLimits = INSPIRATION_IMAGE_LIMITS,
  options: OptimizeOptions = {},
): Promise<OptimizedImage> {
  const fromWorker = await optimizeInWorker(file, limits, options);
  return fromWorker ?? optimizeInPage(file, limits, options);
}
