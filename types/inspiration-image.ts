import type { ImageOrientation } from "@/constants/inspiration-images";

/** Shape used by the inspirational images page. */
export type InspirationImage = {
  id: string;
  category: string;
  orientation: ImageOrientation;
  /** Object path inside the inspiration-images bucket. */
  imagePath: string;
  /** Public URL of the image. */
  imageUrl: string;
};
