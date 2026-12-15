/** Pricing cover images: private, in the pricing-files bucket. */
export const PRICING_COVERS_FOLDER = "covers";

/** Limits — the table / storage policies only accept webp or jpg here. */
export const PRICING_COVER_LIMITS = {
  /** Largest file accepted from the picker, before optimizing. */
  sourceMaxBytes: 25 * 1024 * 1024,
  /** Largest optimized upload (checked again on the server). */
  uploadMaxBytes: 2 * 1024 * 1024,
  /** Shorter side must be at least this many pixels. */
  minDimension: 200,
  /** Longer side is scaled down to this (cards are ~400px wide; 2× + margin). */
  maxDimension: 1600,
  /** WebP quality tried in order until the file fits uploadMaxBytes. */
  qualities: [0.85, 0.8, 0.72, 0.6],
} as const;

/** Uploaded file types → extension. */
export const PRICING_COVER_EXTS = ["webp", "jpg"] as const;
export type PricingCoverExt = (typeof PRICING_COVER_EXTS)[number];

/** Signed URLs for covers live this long (pages are rendered per request). */
export const PRICING_COVER_URL_TTL_SECONDS = 60 * 60;
