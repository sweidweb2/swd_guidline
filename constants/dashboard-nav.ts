import { ROUTES } from "@/constants/routes";

export const DASHBOARD_NAV_ITEMS = [
  { title: "Backup", href: ROUTES.backup },
  { title: "Storage map", href: ROUTES.storageMap },
  { title: "Sections", href: ROUTES.sections },
  { title: "Manage users", href: ROUTES.users },
] as const;

export function getDashboardPageTitle(pathname: string) {
  return (
    DASHBOARD_NAV_ITEMS.find((item) => item.href === pathname)?.title ??
    "Dashboard"
  );
}
