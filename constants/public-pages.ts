/** Public marketing page slugs (home = ""). */
export const PUBLIC_PAGE_SLUGS = [
  "",
  "inspirations",
  "about",
  "portfolio",
  "cv",
  "client-discovery",
  "scope-definition",
  "pricing-guide",
  "pricings",
  "prompts",
  "researches",
  "learning",
  "projects",
  "concepts",
  "media",
  "media/illustrations",
  "media/images",
  "media/documents",
] as const;

export type PublicPageSlug = (typeof PUBLIC_PAGE_SLUGS)[number];
