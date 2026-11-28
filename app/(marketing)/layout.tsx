import type { ReactNode } from "react";

import { siteFooterLabels } from "@/components/layout/site-footer-labels";
import { SiteFooter } from "@/components/layout/site-footer";
import { siteNavLabels } from "@/components/layout/site-nav-labels";
import { SiteNavbar } from "@/components/layout/site-navbar";

export default function MarketingLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <SiteNavbar labels={siteNavLabels()} />
      <div className="flex flex-1 flex-col">{children}</div>
      <SiteFooter labels={siteFooterLabels()} />
    </>
  );
}
