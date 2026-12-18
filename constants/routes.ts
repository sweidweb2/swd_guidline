import type { PublicPageSlug } from "@/constants/public-pages";

export const ROUTES = {
  home: "/",
  login: "/login",
  clientDiscovery: "/client-discovery",
  scopeDefinition: "/scope-definition",
  /** Pricing guide (was /pricing — redirected in next.config.ts). */
  pricingGuide: "/pricing-guide",
  /** Internal (signed-in) page, not in the sitemap. */
  standards: "/standards",
  dashboard: "/dashboard",
  users: "/dashboard/users",
  backup: "/dashboard/backup",
  storageMap: "/dashboard/storage-map",
  crm: "/dashboard/crm",
  crmStartupInvestors: "/dashboard/crm/startup-investors",
  /** UI sections library — admin portal only for now (was /sections). */
  sections: "/dashboard/sections",
} as const;

/** Public marketing path. Home slug `""` → `/`. */
export function publicPath(slug: PublicPageSlug = ""): string {
  return slug === "" ? ROUTES.home : `/${slug}`;
}

/** Details page of a scope definition doc. */
export function scopeDefinitionDocPath(id: string): string {
  return `${ROUTES.scopeDefinition}/${id}`;
}

/** Details page of a CV. */
export function cvPath(id: string): string {
  return `/cv/${id}`;
}

/** Full-page form for a new research. */
export const NEW_RESEARCH_PATH = "/researches/new";

/** Details page of a research. */
export function researchPath(id: string): string {
  return `/researches/${id}`;
}

/** Details page of a pricing (its files). */
export function pricingPath(id: string): string {
  return `/pricings/${id}`;
}

/**
 * Pages only signed-in users can open. Visitors who aren't signed in don't see
 * their links (navbar, footer) and the proxy sends them to /login. Subpaths
 * are included (e.g. /pricings/<id>). /standards belongs to Pricings.
 */
export const SIGNED_IN_ONLY_PATHS = [
  "/pricings",
  "/standards",
  "/prompts",
  "/researches",
  "/media",
] as const;

export function isSignedInOnlyPath(pathname: string): boolean {
  return SIGNED_IN_ONLY_PATHS.some(
    (base) => pathname === base || pathname.startsWith(`${base}/`),
  );
}
