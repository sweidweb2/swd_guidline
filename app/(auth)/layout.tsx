import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

/**
 * Bare shell: no navbar or footer. Visitors who aren't signed-in admins only
 * ever see this page (the proxy sends them here), so it exposes no links or
 * page names.
 */
export default function AuthLayout({ children }: { children: ReactNode }) {
  return <div className="flex flex-1 flex-col">{children}</div>;
}
