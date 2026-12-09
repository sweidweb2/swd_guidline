import type { ReactNode } from "react";

import { ViewModeProvider } from "@/components/content/view-mode";
import { siteFooterLabels } from "@/components/layout/site-footer-labels";
import { SiteFooter } from "@/components/layout/site-footer";
import { siteNavLabels } from "@/components/layout/site-nav-labels";
import { SiteNavbar } from "@/components/layout/site-navbar";

/**
 * Static shell: no server-side auth or cookie reads, so marketing pages can
 * be prerendered. Session-dependent UI (nav links, admin view mode) resolves
 * in the browser via /api/session.
 */
export default function MarketingLayout({ children }: { children: ReactNode }) {
  return (
    <ViewModeProvider>
      <SiteNavbar labels={siteNavLabels()} />
      <div className="flex flex-1 flex-col">{children}</div>
      <SiteFooter labels={siteFooterLabels()} />
    </ViewModeProvider>
  );
}
