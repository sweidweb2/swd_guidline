/** Supabase Storage bucket for inspirational images (public read). */
export const INSPIRATION_IMAGES_BUCKET = "inspiration-images";

/** Folder inside the bucket; storage policies only allow uploads here. */
export const INSPIRATION_IMAGES_FOLDER = "images";

/** Frame used for each image in the masonry grid. */
export const IMAGE_ORIENTATIONS = ["horizontal", "vertical", "square"] as const;
export type ImageOrientation = (typeof IMAGE_ORIENTATIONS)[number];

export const IMAGE_ORIENTATION_LABELS: Record<ImageOrientation, string> = {
  horizontal: "Horizontal",
  vertical: "Vertical",
  square: "Square",
};

/**
 * Aspect ratio (width / height) of each frame. Wide and tall are pushed apart
 * (16:9 vs 2:3) so each orientation reads clearly in the masonry.
 */
export const IMAGE_ORIENTATION_RATIOS: Record<ImageOrientation, number> = {
  horizontal: 16 / 9,
  vertical: 2 / 3,
  square: 1,
};

/** Limits — kept in sync with the table checks and the bucket config. */
export const INSPIRATION_IMAGE_LIMITS = {
  categoryMin: 2,
  categoryMax: 80,
  /** Most images the page holds (also a DB trigger). */
  maxImages: 500,
  /** Most images added in one go from the Add image form. */
  maxPerBatch: 20,
  /** Largest file accepted from the picker, before optimizing. */
  sourceMaxBytes: 25 * 1024 * 1024,
  /** Largest optimized upload (= bucket file_size_limit). */
  uploadMaxBytes: 5 * 1024 * 1024,
  /** Shorter side must be at least this many pixels. */
  minDimension: 200,
  /** Longer side is scaled down to this many pixels (sharp on 4K screens). */
  maxDimension: 2560,
  /** WebP quality tried in order until the file fits uploadMaxBytes. */
  qualities: [0.9, 0.85, 0.8, 0.72],
} as const;

/** Picker accepts these (checked by the file's real bytes too). */
export const INSPIRATION_IMAGE_SOURCE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
] as const;

/** What gets uploaded → storage file extension. */
export const INSPIRATION_IMAGE_UPLOAD_TYPES = {
  "image/webp": "webp",
  "image/jpeg": "jpg",
} as const;
export type InspirationImageUploadMime =
  keyof typeof INSPIRATION_IMAGE_UPLOAD_TYPES;
export type InspirationImageUploadExt =
  (typeof INSPIRATION_IMAGE_UPLOAD_TYPES)[InspirationImageUploadMime];

/** `images/<uuid>.<webp|jpg>` — the only paths the table accepts. */
export const INSPIRATION_IMAGE_PATH_RE =
  /^images\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(webp|jpg)$/;
