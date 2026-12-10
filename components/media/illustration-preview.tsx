import { svgDataUrl } from "@/lib/svg";
import { cn } from "@/lib/utils";

/**
 * Draws saved SVG markup as an image (never inline), so scripts or external
 * loads inside the SVG can't run on the page.
 */
export function IllustrationPreview({
  svg,
  name,
  className,
}: {
  svg: string;
  name: string;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex aspect-square items-center justify-center overflow-hidden rounded-lg bg-muted/50 p-6",
        "bg-[radial-gradient(var(--background-dot)_1px,transparent_1px)] [background-size:14px_14px]",
        className,
      )}
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- inline SVG data URL, nothing to optimize */}
      <img
        src={svgDataUrl(svg)}
        alt={name}
        loading="lazy"
        decoding="async"
        draggable={false}
        className="size-full object-contain"
      />
    </div>
  );
}
