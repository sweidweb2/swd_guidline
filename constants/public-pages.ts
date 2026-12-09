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
] as const;

export type PublicPageSlug = (typeof PUBLIC_PAGE_SLUGS)[number];

export const PUBLIC_PAGE_SLUG_SET = new Set<string>(PUBLIC_PAGE_SLUGS);
