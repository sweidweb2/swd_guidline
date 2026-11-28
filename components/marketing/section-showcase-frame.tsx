import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

type SectionShowcaseFrameProps = {
  children: ReactNode;
  className?: string;
};

/** Own body stage per section — fills what it needs, capped at 100vh. */
export function SectionShowcaseFrame({
  children,
  className,
}: SectionShowcaseFrameProps) {
  return (
    <div
      className={cn(
        "flex h-[min(100vh,100dvh)] max-h-[100vh] w-full flex-col overflow-hidden rounded-xl border border-border bg-card p-3 sm:p-4",
        className,
      )}
    >
      <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
        {children}
      </div>
    </div>
  );
}
