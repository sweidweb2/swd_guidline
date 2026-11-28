"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3Icon,
  BriefcaseIcon,
  DatabaseBackupIcon,
  LayoutDashboardIcon,
  MailIcon,
  SettingsIcon,
  UserPlusIcon,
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
  [ROUTES.dashboard]: LayoutDashboardIcon,
  [ROUTES.users]: UsersIcon,
  [ROUTES.registrations]: UserPlusIcon,
  [ROUTES.portfolio]: BriefcaseIcon,
  [ROUTES.contactUs]: MailIcon,
  [ROUTES.analytics]: BarChart3Icon,
  [ROUTES.backup]: DatabaseBackupIcon,
  [ROUTES.settings]: SettingsIcon,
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
                  item.href === ROUTES.dashboard
                    ? pathname === item.href
                    : pathname === item.href ||
                      pathname.startsWith(`${item.href}/`);

                return (
                  <SidebarMenuItem key={item.href}>
                    <SidebarMenuButton
                      asChild
                      isActive={isActive}
                      tooltip={item.title}
                      className="data-active:bg-white/20 data-active:text-white data-active:hover:bg-white/25 data-active:hover:text-white"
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
