/** Public marketing page slugs (home = ""). */
export const PUBLIC_PAGE_SLUGS = ["", "inspirations", "sections"] as const;

export type PublicPageSlug = (typeof PUBLIC_PAGE_SLUGS)[number];
