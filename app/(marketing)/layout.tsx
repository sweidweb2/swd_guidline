import type { ReactNode } from "react";

import { ViewModeProvider } from "@/components/content/view-mode";
import { siteFooterLabels } from "@/components/layout/site-footer-labels";
import { SiteFooter } from "@/components/layout/site-footer";
import { siteNavLabels } from "@/components/layout/site-nav-labels";
import { SiteNavbar } from "@/components/layout/site-navbar";
import { getAuthUser } from "@/data/auth";
import { getViewMode } from "@/data/view-mode";

export default async function MarketingLayout({
  children,
}: {
  children: ReactNode;
}) {
  const [user, viewMode] = await Promise.all([getAuthUser(), getViewMode()]);

  return (
    <ViewModeProvider isAdmin={Boolean(user)} initialMode={viewMode}>
      <SiteNavbar labels={siteNavLabels()} authenticated={Boolean(user)} />
      <div className="flex flex-1 flex-col">{children}</div>
      <SiteFooter labels={siteFooterLabels()} />
    </ViewModeProvider>
  );
}
