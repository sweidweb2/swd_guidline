"use client";

import { usePathname } from "next/navigation";

import { UserMenu } from "@/components/dashboard/user-menu";
import { Separator } from "@/components/ui/separator";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { getDashboardPageTitle } from "@/constants/dashboard-nav";
import type { PortalUser } from "@/types/user";

export function DashboardHeader({ user }: { user: PortalUser }) {
  const pathname = usePathname();
  const title = getDashboardPageTitle(pathname);

  return (
    <header className="sticky top-0 z-10 flex h-14 shrink-0 items-center gap-2 border-b bg-background/95 px-4 backdrop-blur-sm sm:h-16 sm:px-6">
      <div className="flex min-w-0 flex-1 items-center gap-2">
        <SidebarTrigger className="-ml-1 text-muted-foreground hover:text-foreground" />
        <Separator
          orientation="vertical"
          className="mr-1 hidden data-[orientation=vertical]:h-4 sm:block"
        />
        <div className="min-w-0">
          <p className="hidden text-xs text-muted-foreground sm:block">
            Admin portal
          </p>
          <h1 className="truncate text-sm font-semibold tracking-tight sm:text-base">
            {title}
          </h1>
        </div>
      </div>
      <UserMenu user={user} />
    </header>
  );
}
