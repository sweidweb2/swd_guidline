"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { MenuIcon } from "lucide-react";

import { BrandLogo } from "@/components/brand/logo";
import type { SiteNavLabels } from "@/components/layout/site-nav-labels";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { ROUTES } from "@/constants/routes";
import { useSession } from "@/hooks/use-session";
import { cn } from "@/lib/utils";

type SiteNavbarProps = {
  labels: SiteNavLabels;
  /** Visitor is known to be signed out (auth pages): skip the session request. */
  anonymous?: boolean;
};

function isNavActive(pathname: string, href: string) {
  return pathname === href || (href !== "/" && pathname.startsWith(`${href}/`));
}

export function SiteNavbar({ labels, anonymous = false }: SiteNavbarProps) {
  // Resolved client-side so marketing pages can be statically rendered.
  const authenticated =
    useSession({ fresh: true, skip: anonymous })?.authenticated === true;
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const dashboardHref = labels.dashboard?.href ?? ROUTES.dashboard;
  const loginHref = labels.login?.href ?? ROUTES.login;
  const menuLabel = labels.menuLabel ?? "Menu";

  const authLinks = authenticated ? (
    <Button
      variant="default"
      size="sm"
      asChild
      className="min-h-11 w-full justify-center lg:min-h-8 lg:w-auto"
    >
      <Link href={dashboardHref} onClick={() => setOpen(false)}>
        {labels.dashboard?.label ?? "Dashboard"}
      </Link>
    </Button>
  ) : (
    <Button
      variant="default"
      size="sm"
      asChild
      className="min-h-11 w-full justify-center lg:min-h-8 lg:w-auto"
    >
      <Link href={loginHref} onClick={() => setOpen(false)}>
        {labels.login?.label ?? "Login"}
      </Link>
    </Button>
  );

  return (
    <header className="sticky top-0 z-40 border-b bg-background/80 backdrop-blur">
      <div className="mx-auto flex h-14 w-full max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
        <Link
          href={labels.items[0]?.href ?? ROUTES.home}
          className="font-heading flex shrink-0 items-center gap-2 text-sm font-semibold tracking-tight"
        >
          <BrandLogo priority className="size-8" />
          <span>{labels.brand}</span>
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
                "text-muted-foreground",
                isNavActive(pathname, item.href) &&
                  "font-semibold text-foreground underline decoration-primary decoration-2 underline-offset-8",
              )}
            >
              <Link href={item.href}>{item.label}</Link>
            </Button>
          ))}
          <div className="ml-1 flex shrink-0 items-center gap-1 border-l pl-2">
            <ThemeToggle />
            {authLinks}
          </div>
        </nav>

        <div className="flex items-center gap-1 lg:hidden">
          <ThemeToggle />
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
                      "h-11 justify-start text-muted-foreground",
                      isNavActive(pathname, item.href) &&
                        "font-semibold text-foreground",
                    )}
                  >
                    <Link href={item.href} onClick={() => setOpen(false)}>
                      {item.label}
                    </Link>
                  </Button>
                ))}
                <div className="my-2 border-t" />
                <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
                  {authLinks}
                </div>
              </nav>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}
