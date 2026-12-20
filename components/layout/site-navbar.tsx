"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDownIcon, MenuIcon } from "lucide-react";

import { BrandLogo } from "@/components/brand/logo";
import {
  isNavGroup,
  visibleNavItems,
  type NavItem,
  type SiteNavLabels,
} from "@/components/layout/site-nav-labels";
import { ViewModeToggle } from "@/components/layout/view-mode-toggle";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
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

const ACTIVE_DESKTOP =
  "font-semibold text-foreground underline decoration-primary decoration-2 underline-offset-8";

function firstHref(labels: SiteNavLabels) {
  const first = labels.items[0];
  if (!first) return ROUTES.home;
  return isNavGroup(first) ? (first.items[0]?.href ?? ROUTES.home) : first.href;
}

export function SiteNavbar({ labels, anonymous = false }: SiteNavbarProps) {
  // Resolved client-side so marketing pages can be statically rendered. The
  // proxy only lets signed-in admins reach pages with this navbar, so it
  // starts signed in (links and Dashboard in place from the first paint, no
  // layout shift) and the session only corrects that if it says otherwise.
  const session = useSession({ fresh: true, skip: anonymous });
  const authenticated = !anonymous && (session?.authenticated ?? true);
  const items = visibleNavItems(labels.items, authenticated);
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
      className="min-h-11 w-full justify-center xl:min-h-8 xl:w-auto"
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
      className="min-h-11 w-full justify-center xl:min-h-8 xl:w-auto"
    >
      <Link href={loginHref} onClick={() => setOpen(false)}>
        {labels.login?.label ?? "Login"}
      </Link>
    </Button>
  );

  return (
    <header className="sticky top-0 z-40 border-b bg-background/80 backdrop-blur">
      <div className="mx-auto flex h-14 w-full max-w-screen-2xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8 xl:grid xl:grid-cols-[1fr_auto_1fr] xl:gap-6">
        <Link
          href={firstHref(labels)}
          className="font-heading flex shrink-0 items-center gap-2 justify-self-start text-sm font-semibold tracking-tight whitespace-nowrap"
        >
          <BrandLogo priority className="size-8" />
          <span>{labels.brand}</span>
        </Link>

        <nav
          className="hidden items-center justify-center gap-1 xl:flex 2xl:gap-2"
          aria-label="Primary"
        >
          {items.map((entry) =>
            isNavGroup(entry) ? (
              <NavDropdown
                key={entry.label}
                label={entry.label}
                items={entry.items}
                pathname={pathname}
              />
            ) : (
              <Button
                key={entry.href}
                variant="ghost"
                size="sm"
                asChild
                className={cn(
                  "text-muted-foreground",
                  isNavActive(pathname, entry.href) && ACTIVE_DESKTOP,
                )}
              >
                <Link href={entry.href}>{entry.label}</Link>
              </Button>
            ),
          )}
        </nav>

        <div className="hidden items-center gap-1 justify-self-end xl:flex">
          <ViewModeToggle className="mr-1" />
          <ThemeToggle />
          {authLinks}
        </div>

        <div className="flex items-center gap-1 xl:hidden">
          <ViewModeToggle />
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
                {items.map((entry) =>
                  isNavGroup(entry) ? (
                    <div
                      key={entry.label}
                      role="group"
                      aria-label={entry.label}
                      className="flex flex-col gap-1"
                    >
                      <p className="px-3 pt-2 pb-1 text-xs font-medium tracking-wide text-muted-foreground/80 uppercase">
                        {entry.label}
                      </p>
                      {entry.items.map((item) => (
                        <MobileLink
                          key={item.href}
                          item={item}
                          pathname={pathname}
                          onNavigate={() => setOpen(false)}
                          nested
                        />
                      ))}
                    </div>
                  ) : (
                    <MobileLink
                      key={entry.href}
                      item={entry}
                      pathname={pathname}
                      onNavigate={() => setOpen(false)}
                    />
                  ),
                )}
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

function NavDropdown({
  label,
  items,
  pathname,
}: {
  label: string;
  items: NavItem[];
  pathname: string;
}) {
  const active = items.some((item) => isNavActive(pathname, item.href));
  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="sm"
          className={cn(
            "group gap-1 text-muted-foreground aria-expanded:bg-muted aria-expanded:text-foreground",
            active && ACTIVE_DESKTOP,
          )}
        >
          {label}
          <ChevronDownIcon className="size-3.5 transition-transform duration-200 group-aria-expanded:rotate-180" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="center"
        className="min-w-44"
        // After navigating, don't leave a focus ring on the trigger.
        onCloseAutoFocus={(event) => event.preventDefault()}
      >
        {items.map((item) => {
          const current = isNavActive(pathname, item.href);
          return (
            <DropdownMenuItem key={item.href} asChild>
              <Link
                href={item.href}
                aria-current={current ? "page" : undefined}
                className={cn(
                  "cursor-pointer",
                  current && "font-semibold text-foreground",
                )}
              >
                {item.label}
              </Link>
            </DropdownMenuItem>
          );
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function MobileLink({
  item,
  pathname,
  onNavigate,
  nested,
}: {
  item: NavItem;
  pathname: string;
  onNavigate: () => void;
  nested?: boolean;
}) {
  const current = isNavActive(pathname, item.href);
  return (
    <Button
      variant="ghost"
      asChild
      className={cn(
        "h-11 justify-start text-muted-foreground",
        nested && "pl-6",
        current && "font-semibold text-foreground",
      )}
    >
      <Link
        href={item.href}
        aria-current={current ? "page" : undefined}
        onClick={onNavigate}
      >
        {item.label}
      </Link>
    </Button>
  );
}
