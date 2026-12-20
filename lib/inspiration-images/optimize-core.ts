/**
 * The image optimizer itself: resize + WebP encode, with no DOM access, so
 * the same code runs in a Web Worker (OffscreenCanvas) and, as a fallback,
 * on the main thread (<canvas>). See optimize.ts for the public API.
 */
import {
  INSPIRATION_IMAGE_UPLOAD_TYPES,
  type InspirationImageUploadExt,
  type InspirationImageUploadMime,
} from "@/constants/inspiration-images";
import {
  checkDimensions,
  fitWithin,
  shouldKeepOriginal,
  type ImageLimits,
} from "@/lib/inspiration-images/image-math";
import { formatBytes } from "@/lib/format-bytes";

export type OptimizedImage = {
  blob: Blob;
  mime: InspirationImageUploadMime;
  ext: InspirationImageUploadExt;
  width: number;
  height: number;
  originalSize: number;
  /** True when the original file was already optimal and is uploaded as is. */
  keptOriginal: boolean;
  /**
   * A smaller copy (same type) when `thumbMaxDimension` was asked for and the
   * image is bigger than that.
   */
  thumb?: { blob: Blob; width: number; height: number };
};

export type OptimizeOptions = {
  /** Also make a thumbnail whose longer side is at most this. */
  thumbMaxDimension?: number;
};

export type Decoded = {
  source: CanvasImageSource;
  width: number;
  height: number;
  release: () => void;
};

type AnyCanvas = HTMLCanvasElement | OffscreenCanvas;
type AnyContext = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;

/** How to make and encode canvases where the code runs. */
export type CanvasKit = {
  create: (width: number, height: number) => AnyCanvas;
  encode: (
    canvas: AnyCanvas,
    mime: string,
    quality: number,
  ) => Promise<Blob | null>;
};

/** <canvas> on the main thread. */
export const domCanvasKit: CanvasKit = {
  create: (width, height) => {
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    return canvas;
  },
  encode: (canvas, mime, quality) =>
    new Promise((resolve) =>
      (canvas as HTMLCanvasElement).toBlob(resolve, mime, quality),
    ),
};

/** OffscreenCanvas, in a worker. */
export const offscreenCanvasKit: CanvasKit = {
  create: (width, height) => new OffscreenCanvas(width, height),
  encode: (canvas, mime, quality) =>
    (canvas as OffscreenCanvas)
      .convertToBlob({ type: mime, quality })
      .catch(() => null),
};

function context(canvas: AnyCanvas): AnyContext {
  const ctx = canvas.getContext("2d") as AnyContext | null;
  if (!ctx) throw new Error("Your browser can't process images");
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  return ctx;
}

/**
 * Resizes in halving steps when shrinking a lot: one big downscale skips
 * pixels and looks jagged; stepping keeps fine detail sharp.
 */
function resize(
  kit: CanvasKit,
  from: { source: CanvasImageSource; width: number; height: number },
  width: number,
  height: number,
) {
  let source = from.source;
  let w = from.width;
  let h = from.height;
  while (w / 2 >= width && h / 2 >= height) {
    w = Math.round(w / 2);
    h = Math.round(h / 2);
    const step = kit.create(w, h);
    context(step).drawImage(source, 0, 0, w, h);
    source = step as CanvasImageSource;
  }
  const canvas = kit.create(width, height);
  const ctx = context(canvas);
  ctx.drawImage(source, 0, 0, width, height);
  return { canvas, ctx };
}

/** Thumbnails are small: one quality is enough. */
const THUMB_QUALITY = 0.8;

/**
 * Makes the upload: scales the longer side down to `limits.maxDimension`
 * (never up) and encodes high-quality WebP (lowered in small steps only if
 * needed to fit `limits.uploadMaxBytes`). Browsers that can't encode WebP
 * get JPEG on a white background.
 */
export async function optimizeDecoded(
  file: Blob,
  decoded: Decoded,
  limits: ImageLimits,
  kit: CanvasKit,
  options: OptimizeOptions = {},
): Promise<OptimizedImage> {
  const dims = checkDimensions(
    decoded.width,
    decoded.height,
    limits.minDimension,
  );
  if (!dims.ok) throw new Error(dims.message);

  const target = fitWithin(decoded.width, decoded.height, limits.maxDimension);
  const { canvas, ctx } = resize(kit, decoded, target.width, target.height);

  let mime: InspirationImageUploadMime = "image/webp";
  let blob: Blob | null = null;
  for (const quality of limits.qualities) {
    blob = await kit.encode(canvas, mime, quality);
    if (blob && blob.type !== "image/webp" && mime === "image/webp") {
      // No WebP encoder (older Safari): JPEG has no transparency, so
      // flatten onto white before re-encoding.
      mime = "image/jpeg";
      ctx.globalCompositeOperation = "destination-over";
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      blob = await kit.encode(canvas, mime, quality);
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

  let thumb: OptimizedImage["thumb"];
  const thumbMax = options.thumbMaxDimension;
  if (thumbMax && Math.max(target.width, target.height) > thumbMax) {
    const size = fitWithin(target.width, target.height, thumbMax);
    const small = resize(
      kit,
      {
        source: canvas as CanvasImageSource,
        width: target.width,
        height: target.height,
      },
      size.width,
      size.height,
    );
    const thumbBlob = await kit.encode(small.canvas, finalMime, THUMB_QUALITY);
    if (thumbBlob && thumbBlob.type === finalMime) {
      thumb = { blob: thumbBlob, ...size };
    }
  }

  return {
    blob: keep ? file : blob,
    mime: finalMime,
    ext: INSPIRATION_IMAGE_UPLOAD_TYPES[finalMime],
    width: keep ? decoded.width : target.width,
    height: keep ? decoded.height : target.height,
    originalSize: file.size,
    keptOriginal: keep,
    thumb,
  };
}
