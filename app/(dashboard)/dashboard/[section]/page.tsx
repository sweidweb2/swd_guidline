import { notFound } from "next/navigation";

import { DASHBOARD_NAV_ITEMS } from "@/constants/dashboard-nav";

/** Placeholder for nav sections that don't have a page yet (users has its own route). */
export default async function DashboardSectionPage({
  params,
}: PageProps<"/dashboard/[section]">) {
  const { section } = await params;
  const href = `/dashboard/${section}`;

  if (!DASHBOARD_NAV_ITEMS.some((item) => item.href === href)) {
    notFound();
  }

  return <div className="flex flex-1" />;
}
