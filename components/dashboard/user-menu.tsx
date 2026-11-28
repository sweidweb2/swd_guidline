"use client";

import Link from "next/link";
import type { ComponentType } from "react";
import {
  CircleIcon,
  ContrastIcon,
  HomeIcon,
  LogOutIcon,
  MoonIcon,
  SunIcon,
} from "lucide-react";

import { logout } from "@/actions/auth";
import { usePortalTheme } from "@/components/dashboard/portal-theme-provider";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  PORTAL_THEME_LABELS,
  type PortalTheme,
} from "@/constants/portal-theme";
import { ROUTES } from "@/constants/routes";

const THEME_ICONS: Record<
  PortalTheme,
  ComponentType<{ className?: string }>
> = {
  white: SunIcon,
  half: ContrastIcon,
  black: MoonIcon,
};

export function UserMenu() {
  const { theme, setTheme, mounted } = usePortalTheme();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="size-9 rounded-full"
          aria-label="Open account menu"
        >
          <Avatar size="sm" className="size-8">
            <AvatarFallback className="bg-primary text-xs font-medium text-primary-foreground">
              AD
            </AvatarFallback>
          </Avatar>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-52">
        <DropdownMenuLabel className="font-normal">
          <div className="flex flex-col gap-0.5">
            <span className="text-sm font-medium">Admin</span>
            <span className="text-xs text-muted-foreground">
              Portal account
            </span>
          </div>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuLabel className="text-xs text-muted-foreground">
          Portal theme
        </DropdownMenuLabel>
        <DropdownMenuRadioGroup
          value={mounted ? theme : undefined}
          onValueChange={(value) => setTheme(value as PortalTheme)}
        >
          {(Object.keys(PORTAL_THEME_LABELS) as PortalTheme[]).map((value) => {
            const Icon = THEME_ICONS[value] ?? CircleIcon;
            return (
              <DropdownMenuRadioItem key={value} value={value}>
                <Icon />
                {PORTAL_THEME_LABELS[value]}
              </DropdownMenuRadioItem>
            );
          })}
        </DropdownMenuRadioGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link href={ROUTES.home}>
            <HomeIcon />
            Return home
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem
          variant="destructive"
          onSelect={() => {
            void logout();
          }}
        >
          <LogOutIcon />
          Logout
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
