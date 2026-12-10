/** Public marketing page slugs (home = ""). */
export const PUBLIC_PAGE_SLUGS = [
  "",
  "inspirations",
  "sections",
  "about",
  "portfolio",
  "cv",
  "client-discovery",
  "scope-definition",
  "pricing-guide",
  "pricings",
  "media",
] as const;

export type PublicPageSlug = (typeof PUBLIC_PAGE_SLUGS)[number];
