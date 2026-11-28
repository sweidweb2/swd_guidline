import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

type SectionShowcaseFrameProps = {
  children: ReactNode;
  className?: string;
};

/** Content-sized body stage — only as tall as the section needs, capped at 100vh. */
export function SectionShowcaseFrame({
  children,
  className,
}: SectionShowcaseFrameProps) {
  return (
    <div
      className={cn(
        "w-full max-h-[100vh] overflow-auto rounded-xl border border-border bg-card p-3 sm:p-4",
        className,
      )}
    >
      {children}
    </div>
  );
}
