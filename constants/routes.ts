import type { PublicPageSlug } from "@/constants/public-pages";

export const ROUTES = {
  home: "/",
  login: "/login",
  register: "/register",
  clientDiscovery: "/client-discovery",
  scopeDefinition: "/scope-definition",
  pricing: "/pricing",
  dashboard: "/dashboard",
  users: "/dashboard/users",
  registrations: "/dashboard/registrations",
  portfolio: "/dashboard/portfolio",
  contactUs: "/dashboard/contact-us",
  analytics: "/dashboard/analytics",
  backup: "/dashboard/backup",
  settings: "/dashboard/settings",
} as const;

/** Public marketing path. Home slug `""` → `/`. */
export function publicPath(slug: PublicPageSlug = ""): string {
  return slug === "" ? ROUTES.home : `/${slug}`;
}

/** Details page of a scope definition doc. */
export function scopeDefinitionDocPath(id: string): string {
  return `${ROUTES.scopeDefinition}/${id}`;
}
