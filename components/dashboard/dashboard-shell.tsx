"use client";

import type { ReactNode } from "react";

import { AppSidebar } from "@/components/dashboard/app-sidebar";
import { DashboardHeader } from "@/components/dashboard/dashboard-header";
import {
  PortalThemeProvider,
  usePortalTheme,
} from "@/components/dashboard/portal-theme-provider";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";

function DashboardShellInner({ children }: { children: ReactNode }) {
  const { theme } = usePortalTheme();

  return (
    <SidebarProvider data-portal-theme={theme}>
      <AppSidebar />
      <SidebarInset className="overflow-hidden bg-background">
        <DashboardHeader />
        <div className="flex flex-1 flex-col gap-4 p-4 pt-0 sm:p-6 sm:pt-0">
          {children}
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}

export function DashboardShell({ children }: { children: ReactNode }) {
  return (
    <PortalThemeProvider>
      <DashboardShellInner>{children}</DashboardShellInner>
    </PortalThemeProvider>
  );
}
