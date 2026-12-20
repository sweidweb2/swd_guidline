"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { cn } from "@/lib/utils";

export const ALL_CATEGORIES = "__all__";

/**
 * A row of filter tabs: "All" + one per category, with counts. When the tabs
 * don't fit, the row scrolls horizontally (touch, trackpad, or the mouse
 * wheel) with soft fades on the side(s) that have more tabs.
 */
export function CategoryTabs({
  categories,
  counts,
  total,
  value,
  onChange,
  label = "Filter by category",
  className,
}: {
  categories: string[];
  /** Items per category. */
  counts: Record<string, number>;
  /** Items in "All". */
  total: number;
  /** ALL_CATEGORIES or a category. */
  value: string;
  onChange: (value: string) => void;
  label?: string;
  className?: string;
}) {
  const row = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ left: false, right: false });

  const measure = useCallback(() => {
    const el = row.current;
    if (!el) return;
    const left = el.scrollLeft > 1;
    const right = el.scrollLeft + el.clientWidth < el.scrollWidth - 1;
    // Same edges → same object, so scrolling doesn't re-render the row.
    setEdges((prev) =>
      prev.left === left && prev.right === right ? prev : { left, right },
    );
  }, []);

  useEffect(() => {
    const el = row.current;
    if (!el) return;
    measure();
    const resize = new ResizeObserver(measure);
    resize.observe(el);
    // A plain mouse wheel scrolls the row sideways while it overflows.
    const wheel = (e: WheelEvent) => {
      if (el.scrollWidth <= el.clientWidth) return;
      if (Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
      const atStart = el.scrollLeft <= 0 && e.deltaY < 0;
      const atEnd =
        el.scrollLeft + el.clientWidth >= el.scrollWidth - 1 && e.deltaY > 0;
      if (atStart || atEnd) return; // let the page scroll
      e.preventDefault();
      el.scrollLeft += e.deltaY;
    };
    el.addEventListener("wheel", wheel, { passive: false });
    return () => {
      resize.disconnect();
      el.removeEventListener("wheel", wheel);
    };
  }, [measure, categories.length]);

  // Center the selected tab in the row (clear of the edge fades). Only the
  // row scrolls, never the page.
  useEffect(() => {
    const el = row.current;
    const active = el?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (!el || !active) return;
    el.scrollTo({
      left: active.offsetLeft - (el.clientWidth - active.offsetWidth) / 2,
      behavior: "smooth",
    });
  }, [value]);

  const tabs = [
    { key: ALL_CATEGORIES, label: "All", count: total },
    ...categories.map((c) => ({ key: c, label: c, count: counts[c] ?? 0 })),
  ];

  const fade = 28;
  const mask =
    edges.left || edges.right
      ? `linear-gradient(to right, ${edges.left ? "transparent" : "black"}, black ${edges.left ? fade : 0}px, black calc(100% - ${edges.right ? fade : 0}px), ${edges.right ? "transparent" : "black"})`
      : undefined;

  return (
    <div
      ref={row}
      role="group"
      aria-label={label}
      onScroll={measure}
      style={mask ? { maskImage: mask, WebkitMaskImage: mask } : undefined}
      className={cn(
        "relative flex gap-2 overflow-x-auto overscroll-x-contain scroll-smooth py-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
        className,
      )}
    >
      {tabs.map((tab) => {
        const active = tab.key === value;
        return (
          <button
            key={tab.key}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(tab.key)}
            className={cn(
              "inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-sm whitespace-nowrap transition-colors focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none",
              active
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border bg-background text-muted-foreground hover:bg-accent hover:text-foreground",
            )}
          >
            {tab.label}
            <span
              className={cn(
                "text-xs tabular-nums",
                active
                  ? "text-primary-foreground/80"
                  : "text-muted-foreground/80",
              )}
            >
              {tab.count}
            </span>
          </button>
        );
      })}
    </div>
  );
}

/** Counts per category, for CategoryTabs. */
export function countByCategory<T extends { category: string }>(
  items: T[],
): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const item of items) {
    const key = item.category.trim();
    counts[key] = (counts[key] ?? 0) + 1;
  }
  return counts;
}
