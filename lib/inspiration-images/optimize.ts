"use client";

import {
  INSPIRATION_IMAGE_LIMITS,
  INSPIRATION_IMAGE_UPLOAD_TYPES,
  type InspirationImageUploadExt,
  type InspirationImageUploadMime,
} from "@/constants/inspiration-images";
import {
  checkDimensions,
  fitWithin,
  formatBytes,
  shouldKeepOriginal,
  type ImageLimits,
} from "@/lib/inspiration-images/image-math";

export type OptimizedImage = {
  blob: Blob;
  mime: InspirationImageUploadMime;
  ext: InspirationImageUploadExt;
  width: number;
  height: number;
  originalSize: number;
  /** True when the original file was already optimal and is uploaded as is. */
  keptOriginal: boolean;
};

type Decoded = {
  source: CanvasImageSource;
  width: number;
  height: number;
  release: () => void;
};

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

function canvasOf(width: number, height: number) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Your browser can't process images");
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  return { canvas, ctx };
}

/**
 * Resizes in halving steps when shrinking a lot: one big downscale skips
 * pixels and looks jagged; stepping keeps fine detail sharp.
 */
function resize(decoded: Decoded, width: number, height: number) {
  let source: CanvasImageSource = decoded.source;
  let w = decoded.width;
  let h = decoded.height;
  while (w / 2 >= width && h / 2 >= height) {
    w = Math.round(w / 2);
    h = Math.round(h / 2);
    const step = canvasOf(w, h);
    step.ctx.drawImage(source, 0, 0, w, h);
    source = step.canvas;
  }
  const final = canvasOf(width, height);
  final.ctx.drawImage(source, 0, 0, width, height);
  return final;
}

function toBlob(
  canvas: HTMLCanvasElement,
  mime: string,
  quality: number,
): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, mime, quality));
}

/**
 * Makes the upload: scales the longer side down to `limits.maxDimension`
 * (2560px by default, never up) and encodes high-quality WebP (0.9, lowered in
 * small steps only if needed to fit `limits.uploadMaxBytes`, 5 MB by default).
 * Browsers that can't encode WebP get JPEG on a white background.
 */
export async function optimizeImage(
  file: File,
  limits: ImageLimits = INSPIRATION_IMAGE_LIMITS,
): Promise<OptimizedImage> {
  const decoded = await decode(file);
  try {
    const dims = checkDimensions(
      decoded.width,
      decoded.height,
      limits.minDimension,
    );
    if (!dims.ok) throw new Error(dims.message);

    const target = fitWithin(
      decoded.width,
      decoded.height,
      limits.maxDimension,
    );
    const { canvas, ctx } = resize(decoded, target.width, target.height);

    let mime: InspirationImageUploadMime = "image/webp";
    let blob: Blob | null = null;
    for (const quality of limits.qualities) {
      blob = await toBlob(canvas, mime, quality);
      if (blob && blob.type !== "image/webp" && mime === "image/webp") {
        // No WebP encoder (older Safari): JPEG has no transparency, so
        // flatten onto white before re-encoding.
        mime = "image/jpeg";
        ctx.globalCompositeOperation = "destination-over";
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        blob = await toBlob(canvas, mime, quality);
      }
      if (blob && blob.size <= limits.uploadMaxBytes) break;
    }
    if (!blob) throw new Error("This image could not be converted");
    if (blob.size > limits.uploadMaxBytes) {
      throw new Error(
        `Even optimized this image is ${formatBytes(blob.size)}; the limit is ${formatBytes(limits.uploadMaxBytes)}`,
      );
    }

    const keep = shouldKeepOriginal(
      {
        type: file.type,
        size: file.size,
        width: decoded.width,
        height: decoded.height,
      },
      blob.size,
      limits,
    );
    const finalMime: InspirationImageUploadMime = keep ? "image/webp" : mime;
    return {
      blob: keep ? file : blob,
      mime: finalMime,
      ext: INSPIRATION_IMAGE_UPLOAD_TYPES[finalMime],
      width: keep ? decoded.width : target.width,
      height: keep ? decoded.height : target.height,
      originalSize: file.size,
      keptOriginal: keep,
    };
  } finally {
    decoded.release();
  }
}
