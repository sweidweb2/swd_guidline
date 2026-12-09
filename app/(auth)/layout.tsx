import type { ReactNode } from "react";

import { siteFooterLabels } from "@/components/layout/site-footer-labels";
import { SiteFooter } from "@/components/layout/site-footer";
import { siteNavLabels } from "@/components/layout/site-nav-labels";
import { SiteNavbar } from "@/components/layout/site-navbar";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <>
      {/* The proxy redirects signed-in users away from auth pages. */}
      <SiteNavbar labels={siteNavLabels()} anonymous />
      <div className="flex flex-1 flex-col">{children}</div>
      <SiteFooter labels={siteFooterLabels()} />
    </>
  );
}
