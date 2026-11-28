"use client";

import type { ReactNode } from "react";

import { AppSidebar } from "@/components/dashboard/app-sidebar";
import { DashboardHeader } from "@/components/dashboard/dashboard-header";
import {
  PortalThemeProvider,
  usePortalTheme,
} from "@/components/dashboard/portal-theme-provider";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import type { PortalUser } from "@/types/user";

function DashboardShellInner({
  children,
  user,
}: {
  children: ReactNode;
  user: PortalUser;
}) {
  const { theme } = usePortalTheme();

  return (
    <SidebarProvider data-portal-theme={theme}>
      <AppSidebar />
      <SidebarInset className="overflow-hidden bg-dotted">
        <DashboardHeader user={user} />
        <div className="flex flex-1 flex-col gap-4 p-4 pt-0 sm:p-6 sm:pt-0">
          {children}
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}

export function DashboardShell({
  children,
  user,
}: {
  children: ReactNode;
  user: PortalUser;
}) {
  return (
    <PortalThemeProvider>
      <DashboardShellInner user={user}>{children}</DashboardShellInner>
    </PortalThemeProvider>
  );
}
