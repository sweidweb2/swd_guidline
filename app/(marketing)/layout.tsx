import type { ReactNode } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { ViewModeProvider } from "@/components/content/view-mode";
import { siteFooterLabels } from "@/components/layout/site-footer-labels";
import { SiteFooter } from "@/components/layout/site-footer";
import { siteNavLabels } from "@/components/layout/site-nav-labels";
import { SiteNavbar } from "@/components/layout/site-navbar";
import { ROUTES } from "@/constants/routes";
import { parseViewMode, VIEW_MODE_COOKIE } from "@/constants/view-mode";
import { getCurrentPortalUser } from "@/data/auth";

/**
 * Admin-only shell. The proxy already sends non-admins to /login; this is the
 * second wall. A signed-in non-admin is not redirected (the proxy may still
 * have them cached as admin for a few seconds, which would bounce back here
 * in a loop); they get a bare "no access" message instead.
 * The saved Edit / Preview mode is read here so the first paint is right.
 */
export default async function MarketingLayout({
  children,
}: {
  children: ReactNode;
}) {
  const [user, cookieStore] = await Promise.all([
    getCurrentPortalUser(),
    cookies(),
  ]);
  if (!user) redirect(ROUTES.login);
  if (!user.isAdmin) {
    return (
      <main className="flex flex-1 items-center justify-center p-6 text-sm text-muted-foreground">
        This account does not have access.
      </main>
    );
  }

  return (
    <ViewModeProvider
      initialMode={parseViewMode(cookieStore.get(VIEW_MODE_COOKIE)?.value)}
    >
      <SiteNavbar labels={siteNavLabels()} />
      <div className="flex flex-1 flex-col">{children}</div>
      <SiteFooter labels={siteFooterLabels()} />
    </ViewModeProvider>
  );
}
