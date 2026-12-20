/** A form's cover image (pricings, researches) between picking and saving. */
export type CoverState =
  | { kind: "none" }
  | { kind: "existing"; path: string; url: string | null }
  | {
      kind: "new";
      /** Optimized image to upload. */
      blob: Blob;
      /** Small copy for cards, saved next to the cover (none if already small). */
      thumb: Blob | null;
      mime: string;
      ext: "webp" | "jpg";
      previewUrl: string;
      fileName: string;
      originalSize: number;
      width: number;
      height: number;
    };
