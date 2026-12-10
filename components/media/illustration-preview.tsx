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
        // Always white (also in dark mode) so dark or transparent artwork stays visible.
        "flex aspect-square items-center justify-center overflow-hidden rounded-lg border border-black/[0.06] bg-white p-6",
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
