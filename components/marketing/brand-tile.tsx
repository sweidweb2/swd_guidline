import type { HomeBrand } from "@/constants/home-brands";
import { cn } from "@/lib/utils";

/** An app-icon style square tile with a brand's logo fitted inside. */
export function BrandTile({
  brand,
  className,
}: {
  brand: HomeBrand;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "flex aspect-square items-center justify-center overflow-hidden rounded-[24%] shadow-[0_1px_2px_rgba(0,0,0,0.08),0_10px_24px_-12px_rgba(0,0,0,0.35)] ring-1 ring-black/5",
        className,
      )}
      style={{ backgroundColor: brand.bg }}
    >
      {/* Small static logos from /public: a plain <img> is enough. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={brand.logo}
        alt=""
        loading="lazy"
        decoding="async"
        draggable={false}
        className={cn(
          "object-contain select-none",
          brand.fit === "icon" ? "size-[66%]" : "h-[62%] w-[80%]",
        )}
      />
    </span>
  );
}
