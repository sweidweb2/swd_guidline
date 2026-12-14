import { ImagesIcon } from "lucide-react";

import {
  InspirationImageTile,
  tileHeightRatio,
} from "@/components/media/inspiration-image-tile";
import { Masonry } from "@/components/media/masonry";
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
    <Masonry
      items={images.map((image, index) => ({
        key: image.id,
        heightRatio: tileHeightRatio(image),
        node: <InspirationImageTile image={image} priority={index < 3} />,
      }))}
    />
  );
}
