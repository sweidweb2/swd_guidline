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

/** Details page of a pricing (its files). */
export function pricingPath(id: string): string {
  return `/pricings/${id}`;
}
