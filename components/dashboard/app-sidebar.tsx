"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ContactRoundIcon,
  DatabaseBackupIcon,
  FolderTreeIcon,
  LayoutTemplateIcon,
  UsersIcon,
  type LucideIcon,
} from "lucide-react";

import { BrandLogo } from "@/components/brand/logo";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
} from "@/components/ui/sidebar";
import { DASHBOARD_NAV_ITEMS } from "@/constants/dashboard-nav";
import { ROUTES } from "@/constants/routes";

const NAV_ICONS: Record<
  (typeof DASHBOARD_NAV_ITEMS)[number]["href"],
  LucideIcon
> = {
  [ROUTES.backup]: DatabaseBackupIcon,
  [ROUTES.storageMap]: FolderTreeIcon,
  [ROUTES.sections]: LayoutTemplateIcon,
  [ROUTES.crm]: ContactRoundIcon,
  [ROUTES.users]: UsersIcon,
};

export function AppSidebar() {
  const pathname = usePathname();

  return (
    <Sidebar variant="inset" collapsible="icon">
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size="lg" asChild>
              <Link href={ROUTES.home}>
                <BrandLogo className="size-8 rounded-lg" />
                <span className="font-heading font-medium">SWD Guideline</span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Admin</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {DASHBOARD_NAV_ITEMS.map((item) => {
                const Icon = NAV_ICONS[item.href];
                const isActive =
                  pathname === item.href ||
                  pathname.startsWith(`${item.href}/`);

                return (
                  <SidebarMenuItem key={item.href}>
                    <SidebarMenuButton
                      asChild
                      isActive={isActive}
                      tooltip={item.title}
                      className="data-active:bg-sidebar-primary data-active:text-sidebar-primary-foreground data-active:hover:bg-sidebar-primary/90 data-active:hover:text-sidebar-primary-foreground"
                    >
                      <Link href={item.href}>
                        <Icon />
                        <span>{item.title}</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarRail />
    </Sidebar>
  );
}
