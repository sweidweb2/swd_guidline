/**
 * Brands shown on the home page ("Brands I've worked with").
 *
 * PLACEHOLDERS: invented names and simple marks until the real client logos
 * are added. To use a real logo, set `logo` to an image in /public (e.g.
 * "/images/brands/acme.svg"); the mark is then only the fallback.
 */
export type BrandMark =
  | "circle"
  | "ring"
  | "triangle"
  | "bars"
  | "square"
  | "wave"
  | "letter";

export type HomeBrand = {
  name: string;
  /** Tile background. */
  bg: string;
  /** Mark / letter colour. */
  fg: string;
  mark: BrandMark;
  /** Optional real logo (path under /public). */
  logo?: string;
};

/** Left column (cycles downward). */
export const HOME_BRANDS_LEFT: HomeBrand[] = [
  { name: "Lumen Health", bg: "#E8F1FF", fg: "#2563EB", mark: "circle" },
  { name: "Cedar & Co", bg: "#14532D", fg: "#BBF7D0", mark: "triangle" },
  { name: "Orbit Pay", bg: "#111827", fg: "#F9FAFB", mark: "ring" },
  { name: "Brightside", bg: "#FDE68A", fg: "#92400E", mark: "letter" },
  { name: "Harbor Realty", bg: "#0F766E", fg: "#CCFBF1", mark: "wave" },
  { name: "Pulse Fitness", bg: "#FEE2E2", fg: "#DC2626", mark: "bars" },
  { name: "Quill Studio", bg: "#EDE9FE", fg: "#6D28D9", mark: "square" },
];

/** Right column (cycles upward). */
export const HOME_BRANDS_RIGHT: HomeBrand[] = [
  { name: "Atlas Build", bg: "#F97316", fg: "#FFF7ED", mark: "triangle" },
  { name: "Nova Clinic", bg: "#FFFFFF", fg: "#0EA5E9", mark: "ring" },
  { name: "Ember Foods", bg: "#7F1D1D", fg: "#FECACA", mark: "circle" },
  { name: "Vertex Labs", bg: "#1E1B4B", fg: "#A5B4FC", mark: "bars" },
  { name: "Fern Market", bg: "#DCFCE7", fg: "#15803D", mark: "letter" },
  { name: "Kite Travel", bg: "#0284C7", fg: "#E0F2FE", mark: "wave" },
  { name: "Zenith Legal", bg: "#F5F5F4", fg: "#292524", mark: "square" },
];

/** Every how many ms the columns move one step. */
export const HOME_BRANDS_INTERVAL_MS = 3000;
