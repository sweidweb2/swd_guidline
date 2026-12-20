/**
 * Cover thumbnails (researches, pricings): a small copy saved next to the
 * cover at upload, `<uuid>.webp` → `<uuid>-thumb.webp`, shown on cards so
 * they don't download the full-size cover. Covers saved before thumbnails
 * existed have none; cards then fall back to the cover itself.
 */

/** Longer side of a thumbnail: cards are ~370px wide, so 2× plus a little. */
export const COVER_THUMB_MAX_DIMENSION = 720;

/** Path of a cover's thumbnail (same folder, same extension). */
export function coverThumbPath(path: string): string {
  return path.replace(/\.(webp|jpg)$/, "-thumb.$1");
}
