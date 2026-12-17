import type { PublicPageSlug } from "@/constants/public-pages";
import { isSignedInOnlyPath, publicPath, ROUTES } from "@/constants/routes";

export type NavItem = {
  href: string;
  label: string;
  /** Only shown to signed-in users. */
  signedInOnly?: boolean;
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
  login: NavItem;
};

type NavLink = { slug: PublicPageSlug; label: string };

const NAV: (NavLink | { label: string; items: NavLink[] })[] = [
  { slug: "", label: "Home" },
  { slug: "about", label: "About" },
  { slug: "inspirations", label: "Inspirations" },
  { slug: "pricings", label: "Pricings" },
  { slug: "prompts", label: "Prompts" },
  { slug: "researches", label: "Researches" },
  { slug: "media", label: "Media" },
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
  signedInOnly: isSignedInOnlyPath(publicPath(slug)),
});

/** Entries a visitor may see: sign-in-only links (and empty groups) removed. */
export function visibleNavItems(
  items: NavEntry[],
  authenticated: boolean,
): NavEntry[] {
  if (authenticated) return items;
  return items.flatMap<NavEntry>((entry) => {
    if (!isNavGroup(entry)) return entry.signedInOnly ? [] : [entry];
    const kept = entry.items.filter((item) => !item.signedInOnly);
    return kept.length > 0 ? [{ ...entry, items: kept }] : [];
  });
}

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
    login: { href: ROUTES.login, label: "Login" },
  };
}
