"use client";

import { useMemo, useState, type ReactNode } from "react";

import {
  ALL_CATEGORIES_VALUE,
  CategoryFilter,
} from "@/components/marketing/category-filter";
import { InspirationCard } from "@/components/marketing/inspiration-card";
import { InspirationsEmpty } from "@/components/marketing/inspirations-empty";
import { LinkKindFilter } from "@/components/marketing/link-kind-filter";
import { Button } from "@/components/ui/button";
import {
  ALL_LINK_KINDS_VALUE,
  getInspirationLinkKind,
  type InspirationLinkKindFilter,
} from "@/lib/inspiration-link-kind";
import type { Inspiration } from "@/types/inspiration";

/** Cards rendered per batch — keeps the DOM small as the list grows. */
const BATCH_SIZE = 24;

type InspirationsGridProps = {
  items: Inspiration[];
  categories: string[];
  /** Right-side toolbar slot (e.g. Add inspiration) — same row as the filters. */
  actions?: ReactNode;
};

export function InspirationsGrid({
  items,
  categories,
  actions,
}: InspirationsGridProps) {
  const [category, setCategory] = useState(ALL_CATEGORIES_VALUE);
  const [linkKind, setLinkKind] =
    useState<InspirationLinkKindFilter>(ALL_LINK_KINDS_VALUE);
  const [visibleCount, setVisibleCount] = useState(BATCH_SIZE);

  const filtered = useMemo(() => {
    const wanted = category.toLowerCase();
    return items.filter((item) => {
      if (category && item.category.toLowerCase() !== wanted) {
        return false;
      }
      if (linkKind && getInspirationLinkKind(item.url) !== linkKind) {
        return false;
      }
      return true;
    });
  }, [items, category, linkKind]);

  const visible = filtered.slice(0, visibleCount);
  const remaining = filtered.length - visible.length;

  return (
    <div className="flex flex-1 flex-col gap-6 sm:gap-8">
      <div className="grid grid-cols-1 items-center gap-3 sm:grid-cols-[1fr_minmax(0,28rem)_1fr] sm:gap-4">
        <div className="hidden sm:block" aria-hidden />
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <CategoryFilter
            id="inspirations-category-filter"
            categories={categories}
            value={category}
            onChange={(next) => {
              setCategory(next);
              setVisibleCount(BATCH_SIZE);
            }}
            className="mx-0 w-full max-w-none"
          />
          <LinkKindFilter
            id="inspirations-link-kind-filter"
            value={linkKind}
            onChange={(next) => {
              setLinkKind(next);
              setVisibleCount(BATCH_SIZE);
            }}
          />
        </div>
        <div className="flex justify-stretch sm:justify-end">
          {actions ?? null}
        </div>
      </div>

      {items.length === 0 ? (
        <InspirationsEmpty className="flex-1 py-16" />
      ) : filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border bg-muted/40 px-6 py-12 text-center">
          <p className="text-sm text-muted-foreground">
            No inspirations match these filters.
          </p>
        </div>
      ) : (
        <>
          <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {visible.map((item) => (
              <li key={item.id} className="min-w-0">
                <InspirationCard item={item} />
              </li>
            ))}
          </ul>
          {remaining > 0 ? (
            <div className="flex justify-center">
              <Button
                variant="outline"
                className="min-h-11 w-full sm:min-h-9 sm:w-auto"
                onClick={() => setVisibleCount((count) => count + BATCH_SIZE)}
              >
                Show {Math.min(remaining, BATCH_SIZE)} more
              </Button>
            </div>
          ) : null}
        </>
      )}
    </div>
  );
}
