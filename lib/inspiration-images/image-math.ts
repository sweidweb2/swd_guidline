import {
  INSPIRATION_IMAGE_LIMITS,
  INSPIRATION_IMAGE_SOURCE_TYPES,
  type ImageOrientation,
} from "@/constants/inspiration-images";
import { sniffImageType } from "@/lib/projects/image-file";

/** Size limits an optimized upload must meet (defaults: inspiration images). */
export type ImageLimits = {
  minDimension: number;
  maxDimension: number;
  uploadMaxBytes: number;
  qualities: readonly number[];
};

/** Scales so the longer side is at most `max`; never upscales. */
export function fitWithin(
  width: number,
  height: number,
  max: number = INSPIRATION_IMAGE_LIMITS.maxDimension,
): { width: number; height: number } {
  const scale = Math.min(1, max / Math.max(width, height));
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  };
}

/** Best frame for the image's own shape (±10% counts as square). */
export function suggestOrientation(
  width: number,
  height: number,
): ImageOrientation {
  const ratio = width / height;
  if (ratio > 1.1) return "horizontal";
  if (ratio < 1 / 1.1) return "vertical";
  return "square";
}

export type SourceCheck = { ok: true } | { ok: false; message: string };

const MB = 1024 * 1024;

/**
 * Checks a picked file before optimizing: size, declared type and that the
 * bytes really are that image type (a renamed file is rejected).
 */
export function checkSourceImage(
  file: { size: number; type: string },
  head: Uint8Array,
): SourceCheck {
  if (file.size === 0) return { ok: false, message: "That file is empty" };
  if (file.size > INSPIRATION_IMAGE_LIMITS.sourceMaxBytes) {
    return {
      ok: false,
      message: `Image must be ${INSPIRATION_IMAGE_LIMITS.sourceMaxBytes / MB} MB or smaller`,
    };
  }
  const accepted: readonly string[] = INSPIRATION_IMAGE_SOURCE_TYPES;
  if (!accepted.includes(file.type)) {
    return { ok: false, message: "Use a JPG, PNG, WebP or AVIF image" };
  }
  if (sniffImageType(head) !== file.type) {
    return { ok: false, message: "That file isn't a valid image" };
  }
  return { ok: true };
}

/** Rejects images too small to look good in the grid. */
export function checkDimensions(
  width: number,
  height: number,
  min: number = INSPIRATION_IMAGE_LIMITS.minDimension,
): SourceCheck {
  return Math.min(width, height) < min
    ? {
        ok: false,
        message: `Image is too small (${width}×${height}). The shorter side must be at least ${min}px`,
      }
    : { ok: true };
}

/**
 * Keeps the original file instead of the re-encoded one when the original is
 * already an uploadable WebP at the target size and no larger: re-encoding
 * would only lose quality.
 */
export function shouldKeepOriginal(
  original: { type: string; size: number; width: number; height: number },
  optimizedSize: number,
  limits: Pick<
    ImageLimits,
    "maxDimension" | "uploadMaxBytes"
  > = INSPIRATION_IMAGE_LIMITS,
): boolean {
  const fits = Math.max(original.width, original.height) <= limits.maxDimension;
  return (
    original.type === "image/webp" &&
    fits &&
    original.size <= limits.uploadMaxBytes &&
    original.size <= optimizedSize
  );
}

/** "2.4 MB", "640 KB". */
export function formatBytes(bytes: number): string {
  return bytes >= MB
    ? `${(bytes / MB).toFixed(1)} MB`
    : `${Math.max(1, Math.round(bytes / 1024))} KB`;
}
