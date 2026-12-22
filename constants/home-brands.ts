/**
 * Brands shown on the home page ("Brands I've worked with"). Logos live in
 * public/images/brands (trimmed, transparent WebP).
 */
export type HomeBrand = {
  name: string;
  /** Logo path under /public. */
  logo: string;
  /** Tile background behind the logo. */
  bg: string;
  /** "icon" = square mark; "wide" = wordmark (fills more of the width). */
  fit: "icon" | "wide";
};

export const HOME_BRANDS: HomeBrand[] = [
  {
    name: "Etkan",
    logo: "/images/brands/etkan.webp",
    bg: "#FFFFFF",
    fit: "wide",
  },
  {
    name: "Original IQ",
    logo: "/images/brands/original-iq.webp",
    bg: "#FFFFFF",
    fit: "wide",
  },
  {
    name: "Food app",
    logo: "/images/brands/food-icon.webp",
    bg: "#FFFFFF",
    fit: "icon",
  },
  {
    name: "Münster German",
    logo: "/images/brands/munster.webp",
    bg: "#FFFFFF",
    fit: "wide",
  },
  {
    name: "Theralink",
    logo: "/images/brands/theralink.webp",
    bg: "#FFFFFF",
    fit: "wide",
  },
  {
    name: "Aviora Wear",
    logo: "/images/brands/aviora-wear.webp",
    bg: "#F5EFE6",
    fit: "wide",
  },
  {
    name: "Telecel Global Services",
    logo: "/images/brands/telecel.webp",
    bg: "#FFFFFF",
    fit: "icon",
  },
  {
    name: "Africa Startup Initiative",
    logo: "/images/brands/africa-startup-initiative.webp",
    bg: "#FFFFFF",
    fit: "icon",
  },
  {
    name: "SWD Guideline",
    logo: "/images/brands/swd-pen.webp",
    bg: "#FFFFFF",
    fit: "icon",
  },
];

/**
 * Each column shows every brand twice, so a logo never appears twice in the
 * five visible slots, and enough tiles stay hidden for a smooth wrap. The
 * right column starts half-way through, so the sides differ.
 */
const half = Math.ceil(HOME_BRANDS.length / 2);
const rotated = [...HOME_BRANDS.slice(half), ...HOME_BRANDS.slice(0, half)];

/** Left column (cycles downward). */
export const HOME_BRANDS_LEFT: HomeBrand[] = [...HOME_BRANDS, ...HOME_BRANDS];

/** Right column (cycles upward). */
export const HOME_BRANDS_RIGHT: HomeBrand[] = [...rotated, ...rotated];

/** Every how many ms the columns move one step. */
export const HOME_BRANDS_INTERVAL_MS = 3000;
