import type { PublicPageSlug } from "@/constants/public-pages";
import { publicPath, ROUTES } from "@/constants/routes";

export type NavItem = {
  href: string;
  label: string;
};

export type SiteNavLabels = {
  brand: string;
  items: NavItem[];
  menuLabel: string;
  dashboard: NavItem;
  login: NavItem;
};

const NAV: { slug: PublicPageSlug; label: string }[] = [
  { slug: "", label: "Home" },
  { slug: "about", label: "About" },
  { slug: "inspirations", label: "Inspirations" },
  { slug: "sections", label: "Sections" },
  { slug: "portfolio", label: "My portfolio" },
];

export function siteNavLabels(): SiteNavLabels {
  return {
    brand: "SWD Guideline",
    menuLabel: "Menu",
    items: NAV.map(({ slug, label }) => ({
      href: publicPath(slug),
      label,
    })),
    dashboard: { href: ROUTES.dashboard, label: "Dashboard" },
    login: { href: ROUTES.login, label: "Login" },
  };
}
