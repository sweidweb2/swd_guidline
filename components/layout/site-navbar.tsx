"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { MenuIcon } from "lucide-react";

import type { SiteNavLabels } from "@/components/layout/site-nav-labels";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { ROUTES } from "@/constants/routes";
import { cn } from "@/lib/utils";

type SiteNavbarProps = {
  labels: SiteNavLabels;
};

function isNavActive(pathname: string, href: string) {
  return pathname === href || (href !== "/" && pathname.startsWith(`${href}/`));
}

export function SiteNavbar({ labels }: SiteNavbarProps) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const dashboardHref = labels.dashboard?.href ?? ROUTES.dashboard;
  const loginHref = labels.login?.href ?? ROUTES.login;
  const registerHref = labels.register?.href ?? ROUTES.register;
  const menuLabel = labels.menuLabel ?? "Menu";

  const authLinks = (
    <>
      <Button
        variant="ghost"
        size="sm"
        asChild
        className={cn(
          "min-h-11 justify-start lg:min-h-8",
          pathname.startsWith(dashboardHref) && "bg-muted",
        )}
      >
        <Link href={dashboardHref} onClick={() => setOpen(false)}>
          {labels.dashboard?.label ?? "Dashboard"}
        </Link>
      </Button>
      <Button
        variant="ghost"
        size="sm"
        asChild
        className={cn(
          "min-h-11 justify-start lg:min-h-8",
          pathname === loginHref && "bg-muted",
        )}
      >
        <Link href={loginHref} onClick={() => setOpen(false)}>
          {labels.login?.label ?? "Login"}
        </Link>
      </Button>
      <Button size="sm" asChild className="min-h-11 lg:min-h-8">
        <Link href={registerHref} onClick={() => setOpen(false)}>
          {labels.register?.label ?? "Register"}
        </Link>
      </Button>
    </>
  );

  return (
    <header className="sticky top-0 z-40 border-b bg-background/80 backdrop-blur">
      <div className="mx-auto flex h-14 w-full max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
        <Link
          href={labels.items[0]?.href ?? ROUTES.home}
          className="font-heading shrink-0 text-sm font-semibold tracking-tight"
        >
          {labels.brand}
        </Link>

        <nav
          className="hidden min-w-0 flex-1 items-center justify-end gap-1 lg:flex"
          aria-label="Primary"
        >
          {labels.items.map((item) => (
            <Button
              key={item.href}
              variant="ghost"
              size="sm"
              asChild
              className={cn(
                isNavActive(pathname, item.href) && "bg-muted font-semibold",
              )}
            >
              <Link href={item.href}>{item.label}</Link>
            </Button>
          ))}
          <div className="ml-1 flex shrink-0 items-center gap-1 border-l pl-2">
            {authLinks}
          </div>
        </nav>

        <div className="flex items-center gap-1 lg:hidden">
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="min-h-11 min-w-11"
                aria-label={menuLabel}
              >
                <MenuIcon className="size-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="w-full gap-0 p-0 sm:max-w-sm">
              <SheetHeader className="border-b">
                <SheetTitle>{menuLabel}</SheetTitle>
              </SheetHeader>
              <nav
                className="flex flex-1 flex-col gap-1 overflow-y-auto p-4"
                aria-label="Primary"
              >
                {labels.items.map((item) => (
                  <Button
                    key={item.href}
                    variant="ghost"
                    asChild
                    className={cn(
                      "h-11 justify-start",
                      isNavActive(pathname, item.href) &&
                        "bg-muted font-semibold",
                    )}
                  >
                    <Link href={item.href} onClick={() => setOpen(false)}>
                      {item.label}
                    </Link>
                  </Button>
                ))}
                <div className="my-2 border-t" />
                <div className="flex flex-col gap-1">{authLinks}</div>
              </nav>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}
