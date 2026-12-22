import type { HomeBrand } from "@/constants/home-brands";
import { cn } from "@/lib/utils";

/** The simple placeholder mark drawn on a tile (viewBox 0 0 40 40). */
function Mark({ brand }: { brand: HomeBrand }) {
  const { fg, mark, name } = brand;
  switch (mark) {
    case "circle":
      return <circle cx="20" cy="20" r="11" fill={fg} />;
    case "ring":
      return (
        <circle
          cx="20"
          cy="20"
          r="10"
          fill="none"
          stroke={fg}
          strokeWidth="5"
        />
      );
    case "triangle":
      return <path d="M20 8 33 31H7Z" fill={fg} />;
    case "bars":
      return (
        <g fill={fg}>
          <rect x="9" y="20" width="5" height="12" rx="2.5" />
          <rect x="17.5" y="13" width="5" height="19" rx="2.5" />
          <rect x="26" y="8" width="5" height="24" rx="2.5" />
        </g>
      );
    case "square":
      return (
        <rect
          x="11"
          y="11"
          width="18"
          height="18"
          rx="4"
          fill={fg}
          transform="rotate(45 20 20)"
        />
      );
    case "wave":
      return (
        <path
          d="M6 24c4-6 8-6 12 0s8 6 12 0 4-6 4-6"
          fill="none"
          stroke={fg}
          strokeWidth="4.5"
          strokeLinecap="round"
        />
      );
    case "letter":
      return (
        <text
          x="20"
          y="21"
          textAnchor="middle"
          dominantBaseline="central"
          fontSize="22"
          fontWeight="700"
          fontFamily="inherit"
          fill={fg}
        >
          {name.charAt(0)}
        </text>
      );
  }
}

/** An app-icon style tile for one brand (real logo, or placeholder mark). */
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
      {brand.logo ? (
        // Small static logos from /public: a plain <img> is enough.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={brand.logo}
          alt=""
          className="size-[62%] object-contain"
          loading="lazy"
          decoding="async"
        />
      ) : (
        <svg viewBox="0 0 40 40" aria-hidden className="size-[58%]">
          <Mark brand={brand} />
        </svg>
      )}
    </span>
  );
}
