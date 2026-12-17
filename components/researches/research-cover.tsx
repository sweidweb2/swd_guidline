import { BookOpenTextIcon } from "lucide-react";

import { cn } from "@/lib/utils";

/**
 * A research's cover: the signed image URL, or a calm placeholder with the
 * category's initial. Covers are already optimized on upload and served from
 * a private bucket, so a plain <img> (no image optimizer caching them).
 */
export function ResearchCover({
  url,
  category,
  className,
  imgClassName,
  small = false,
}: {
  url: string | null;
  category: string;
  className?: string;
  imgClassName?: string;
  small?: boolean;
}) {
  return (
    <div className={cn("relative overflow-hidden bg-muted", className)}>
      {url ? (
        // eslint-disable-next-line @next/next/no-img-element -- signed URL of a private, pre-optimized image
        <img
          src={url}
          alt=""
          loading="lazy"
          decoding="async"
          className={cn(
            "absolute inset-0 size-full object-cover",
            imgClassName,
          )}
        />
      ) : (
        <div
          aria-hidden
          className="absolute inset-0 flex items-center justify-center bg-[radial-gradient(circle_at_30%_20%,color-mix(in_srgb,var(--brand-green)_14%,transparent),transparent_60%)]"
        >
          {small ? (
            <span className="font-heading text-sm font-semibold text-muted-foreground uppercase">
              {category.trim().charAt(0) || "R"}
            </span>
          ) : (
            <BookOpenTextIcon className="size-8 text-muted-foreground/60" />
          )}
        </div>
      )}
    </div>
  );
}
