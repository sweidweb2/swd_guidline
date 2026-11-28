import type { ReactNode } from "react";
import { redirect } from "next/navigation";

import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { ROUTES } from "@/constants/routes";
import { getCurrentPortalUser } from "@/data/auth";

export default async function DashboardLayout({
  children,
}: {
  children: ReactNode;
}) {
  const user = await getCurrentPortalUser();
  if (!user) {
    redirect(ROUTES.login);
  }

  return <DashboardShell user={user}>{children}</DashboardShell>;
}
