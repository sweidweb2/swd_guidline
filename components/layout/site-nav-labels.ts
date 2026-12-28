import type { PublicPageSlug } from "@/constants/public-pages";
import { publicPath, ROUTES } from "@/constants/routes";

export type NavItem = {
  href: string;
  label: string;
};

/** A navbar entry that opens a dropdown of links. */
export type NavGroup = {
  label: string;
  items: NavItem[];
};

export type NavEntry = NavItem | NavGroup;

export function isNavGroup(entry: NavEntry): entry is NavGroup {
  return "items" in entry;
}

export type SiteNavLabels = {
  brand: string;
  items: NavEntry[];
  menuLabel: string;
  dashboard: NavItem;
};

type NavLink = { slug: PublicPageSlug; label: string };

const NAV: (NavLink | { label: string; items: NavLink[] })[] = [
  { slug: "", label: "Home" },
  { slug: "about", label: "About" },
  { slug: "pricings", label: "Pricings" },
  { slug: "prompts", label: "Prompts" },
  { slug: "researches", label: "Researches" },
  { slug: "learning", label: "Learning" },
  { slug: "projects", label: "Projects" },
  {
    label: "Resources",
    items: [
      { slug: "media", label: "Media" },
      { slug: "inspirations", label: "Inspirations" },
      { slug: "concepts", label: "Concepts" },
    ],
  },
  {
    label: "My portfolio",
    items: [
      { slug: "portfolio", label: "My projects" },
      { slug: "cv", label: "My CV" },
    ],
  },
];

const toItem = ({ slug, label }: NavLink): NavItem => ({
  href: publicPath(slug),
  label,
});

export function siteNavLabels(): SiteNavLabels {
  return {
    brand: "SWD Guideline",
    menuLabel: "Menu",
    items: NAV.map((entry) =>
      "items" in entry
        ? { label: entry.label, items: entry.items.map(toItem) }
        : toItem(entry),
    ),
    dashboard: { href: ROUTES.dashboard, label: "Dashboard" },
  };
}
