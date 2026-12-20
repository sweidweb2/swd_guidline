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
  if (!user) redirect(ROUTES.login);
  // The whole app is admin-only (the proxy also enforces this). Don't redirect
  // a non-admin to /login: the proxy may still have them cached as an admin
  // (e.g. just demoted) and would bounce them back here, looping.
  if (!user.isAdmin) {
    return (
      <main className="flex flex-1 items-center justify-center px-4 py-16">
        <p className="text-muted-foreground">
          This account does not have access.
        </p>
      </main>
    );
  }

  return <DashboardShell user={user}>{children}</DashboardShell>;
}
