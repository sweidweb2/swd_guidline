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
  "prompts",
  "media",
  "media/illustrations",
  "media/images",
] as const;

export type PublicPageSlug = (typeof PUBLIC_PAGE_SLUGS)[number];
