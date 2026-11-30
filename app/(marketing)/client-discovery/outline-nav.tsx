import { ChevronDownIcon } from "lucide-react";

import { cn } from "@/lib/utils";

import { SectionOutline, type OutlineItem } from "./section-outline";

/** Desktop sticky "On this page" sidebar (lg and up). */
export function OutlineSidebar({
  items,
  offset,
  withModeBar,
}: {
  items: OutlineItem[];
  offset: number;
  withModeBar: boolean;
}) {
  return (
    <aside className="hidden lg:block">
      <nav
        aria-label="On this page"
        className={cn("sticky pb-6", withModeBar ? "top-36" : "top-20")}
      >
        <p className="mb-3 text-xs font-semibold tracking-[0.14em] text-muted-foreground uppercase">
          On this page
        </p>
        {/* Only the list scrolls (thin theme-colored scrollbar). */}
        <div
          className={cn(
            "scrollbar-brand overflow-y-auto overscroll-contain pr-1",
            withModeBar
              ? "max-h-[calc(100vh-13rem)]"
              : "max-h-[calc(100vh-9rem)]",
          )}
        >
          <SectionOutline items={items} offset={offset} />
        </div>
      </nav>
    </aside>
  );
}

/** Mobile/tablet: collapsible "On this page" box above the content. */
export function OutlineMobile({
  items,
  offset,
}: {
  items: OutlineItem[];
  offset: number;
}) {
  if (items.length < 2) return null;
  return (
    <details className="group mb-6 rounded-xl border border-border/80 bg-card/60 lg:hidden">
      <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 px-4 text-sm font-medium text-foreground [&::-webkit-details-marker]:hidden">
        On this page
        <ChevronDownIcon className="size-4 text-muted-foreground transition-transform group-open:rotate-180" />
      </summary>
      <nav aria-label="On this page" className="px-4 pb-3">
        <SectionOutline items={items} offset={offset} />
      </nav>
    </details>
  );
}
