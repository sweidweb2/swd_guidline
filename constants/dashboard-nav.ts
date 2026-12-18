import { ROUTES } from "@/constants/routes";

export const DASHBOARD_NAV_ITEMS = [
  { title: "Backup", href: ROUTES.backup },
  { title: "Storage map", href: ROUTES.storageMap },
  { title: "Sections", href: ROUTES.sections },
  { title: "CRM", href: ROUTES.crm },
  { title: "Manage users", href: ROUTES.users },
] as const;

/** Titles of pages below a nav item (e.g. a CRM database). */
const NESTED_TITLES: Record<string, string> = {
  [ROUTES.crmStartupInvestors]: "Startup investors",
};

export function getDashboardPageTitle(pathname: string) {
  if (NESTED_TITLES[pathname]) return NESTED_TITLES[pathname];
  return (
    DASHBOARD_NAV_ITEMS.find(
      (item) => pathname === item.href || pathname.startsWith(`${item.href}/`),
    )?.title ?? "Dashboard"
  );
}
