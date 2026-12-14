import type { ReactNode } from "react";
import Image from "next/image";

import {
  InspirationImageDownload,
  InspirationImagePreview,
} from "@/components/media/inspiration-image-preview";
import { IMAGE_ORIENTATION_RATIOS } from "@/constants/inspiration-images";
import { cn } from "@/lib/utils";
import type { InspirationImage } from "@/types/inspiration-image";

/** height / width of a tile, for balancing the masonry columns. */
export function tileHeightRatio(image: InspirationImage) {
  return 1 / IMAGE_ORIENTATION_RATIOS[image.orientation];
}

/** Served widths per layout: full width on phones, ½ / ⅓ of max-w-6xl above. */
const SIZES =
  "(min-width: 1152px) 368px, (min-width: 1024px) 31vw, (min-width: 640px) 48vw, 100vw";

/**
 * One image in its orientation frame (cropped to fit), with its category and
 * hover buttons to preview the full image or download it.
 */
export function InspirationImageTile({
  image,
  actions,
  priority = false,
}: {
  image: InspirationImage;
  /** Edit-mode menu over the top-right corner. */
  actions?: ReactNode;
  /** First tiles above the fold load eagerly. */
  priority?: boolean;
}) {
  return (
    <figure
      className={cn(
        "group relative w-full overflow-hidden rounded-xl border border-border/80 bg-muted",
        "shadow-[0_10px_28px_-18px_rgba(18,18,18,0.25)] dark:border-white/[0.09]",
      )}
      style={{ aspectRatio: IMAGE_ORIENTATION_RATIOS[image.orientation] }}
    >
      <Image
        src={image.imageUrl}
        alt={`${image.category} inspiration`}
        fill
        sizes={SIZES}
        priority={priority}
        className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.02]"
      />
      <figcaption className="pointer-events-none absolute bottom-3 left-3 max-w-[calc(100%-1.5rem)] truncate rounded-md bg-black/55 px-2 py-1 text-[11px] font-medium tracking-wide text-white uppercase backdrop-blur-sm">
        {image.category}
      </figcaption>
      <div className="absolute top-3 left-3 flex gap-2">
        <InspirationImagePreview image={image} />
        <InspirationImageDownload image={image} />
      </div>
      {actions ? <div className="absolute top-3 right-3">{actions}</div> : null}
    </figure>
  );
}
