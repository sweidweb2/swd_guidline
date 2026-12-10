import type { ReactNode } from "react";
import Image from "next/image";

import { IMAGE_ORIENTATION_RATIOS } from "@/constants/inspiration-images";
import { cn } from "@/lib/utils";
import type { InspirationImage } from "@/types/inspiration-image";

/** CSS-columns masonry: 1 / 2 / 3 columns, tiles never split across columns. */
export const MASONRY_CLASS =
  "columns-1 gap-4 sm:columns-2 sm:gap-5 lg:columns-3 lg:gap-6";
export const MASONRY_ITEM_CLASS = "mb-4 break-inside-avoid sm:mb-5 lg:mb-6";

/** Served widths per layout: full width on phones, ½ / ⅓ of max-w-6xl above. */
const SIZES =
  "(min-width: 1152px) 368px, (min-width: 1024px) 31vw, (min-width: 640px) 48vw, 100vw";

/** One image in its orientation frame (cropped to fit), with its category. */
export function InspirationImageTile({
  image,
  actions,
  linkToOriginal = false,
  priority = false,
}: {
  image: InspirationImage;
  /** Edit-mode menu over the top-right corner. */
  actions?: ReactNode;
  /** Visitor view: clicking opens the full image in a new tab. */
  linkToOriginal?: boolean;
  /** First tiles above the fold load eagerly. */
  priority?: boolean;
}) {
  const picture = (
    <Image
      src={image.imageUrl}
      alt={`${image.category} inspiration`}
      fill
      sizes={SIZES}
      priority={priority}
      className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.02]"
    />
  );

  return (
    <figure
      className={cn(
        "group relative w-full overflow-hidden rounded-xl border border-border/80 bg-muted",
        "shadow-[0_10px_28px_-18px_rgba(18,18,18,0.25)] dark:border-white/[0.09]",
      )}
      style={{ aspectRatio: IMAGE_ORIENTATION_RATIOS[image.orientation] }}
    >
      {linkToOriginal ? (
        <a
          href={image.imageUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Open ${image.category} image in a new tab`}
          className="absolute inset-0 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none focus-visible:ring-inset"
        >
          {picture}
        </a>
      ) : (
        picture
      )}
      <figcaption className="pointer-events-none absolute bottom-3 left-3 max-w-[calc(100%-1.5rem)] truncate rounded-md bg-black/55 px-2 py-1 text-[11px] font-medium tracking-wide text-white uppercase backdrop-blur-sm">
        {image.category}
      </figcaption>
      {actions ? <div className="absolute top-3 right-3">{actions}</div> : null}
    </figure>
  );
}
