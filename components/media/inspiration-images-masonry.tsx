import { ImagesIcon } from "lucide-react";

import {
  InspirationImageTile,
  MASONRY_CLASS,
  MASONRY_ITEM_CLASS,
} from "@/components/media/inspiration-image-tile";
import type { InspirationImage } from "@/types/inspiration-image";

/** Visitor view of the inspirational images. */
export function InspirationImagesMasonry({
  images,
}: {
  images: InspirationImage[];
}) {
  if (images.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed px-6 py-16 text-center">
        <ImagesIcon className="size-8 text-muted-foreground" />
        <p className="font-medium text-foreground">Images are coming soon</p>
      </div>
    );
  }
  return (
    <ul className={MASONRY_CLASS}>
      {images.map((image, index) => (
        <li key={image.id} className={MASONRY_ITEM_CLASS}>
          <InspirationImageTile
            image={image}
            linkToOriginal
            priority={index < 3}
          />
        </li>
      ))}
    </ul>
  );
}
