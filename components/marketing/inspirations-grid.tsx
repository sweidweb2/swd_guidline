"use client";

import {
  useMemo,
  useOptimistic,
  useState,
  useTransition,
  type ReactNode,
} from "react";
import { StarIcon } from "lucide-react";
import { toast } from "sonner";

import { setInspirationStarred } from "@/actions/inspirations";

import {
  ALL_CATEGORIES_VALUE,
  CategoryFilter,
} from "@/components/marketing/category-filter";
import { InspirationCard } from "@/components/marketing/inspiration-card";
import { InspirationsEmpty } from "@/components/marketing/inspirations-empty";
import { LinkKindFilter } from "@/components/marketing/link-kind-filter";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { useSession } from "@/hooks/use-session";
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
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [visibleCount, setVisibleCount] = useState(BATCH_SIZE);

  const session = useSession();
  const canStar = session?.isAdmin === true;
  const [, startTransition] = useTransition();
  // Stars flip instantly; when the action settles React drops the optimistic
  // value and falls back to `items` — refreshed by updateTag on success, the
  // original value on failure (so a failed write reverts on its own).
  const [optimisticItems, applyStar] = useOptimistic(
    items,
    (state, change: { id: string; starred: boolean }) =>
      state.map((item) =>
        item.id === change.id ? { ...item, starred: change.starred } : item,
      ),
  );

  function toggleStar(item: Inspiration) {
    const starred = !item.starred;
    startTransition(async () => {
      applyStar({ id: item.id, starred });
      const result = await setInspirationStarred({ id: item.id, starred });
      if (result.status !== "success") {
        toast.error(result.message);
      }
    });
  }

  // Dropdown filters first; "favorites only" narrows that result.
  const dropdownFiltered = useMemo(() => {
    const wanted = category.toLowerCase();
    return optimisticItems.filter((item) => {
      if (category && item.category.toLowerCase() !== wanted) {
        return false;
      }
      if (linkKind && getInspirationLinkKind(item.url) !== linkKind) {
        return false;
      }
      return true;
    });
  }, [optimisticItems, category, linkKind]);

  const favoriteCount = useMemo(
    () => dropdownFiltered.filter((item) => item.starred).length,
    [dropdownFiltered],
  );
  const filtered = favoritesOnly
    ? dropdownFiltered.filter((item) => item.starred)
    : dropdownFiltered;

  const visible = filtered.slice(0, visibleCount);
  const remaining = filtered.length - visible.length;

  return (
    <div className="flex flex-1 flex-col gap-6 sm:gap-8">
      <div className="grid grid-cols-1 items-start gap-3 sm:grid-cols-[1fr_minmax(0,28rem)_1fr] sm:gap-4">
        <div className="hidden sm:block" aria-hidden />
        <div className="flex flex-col gap-3">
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
          <div className="flex items-center justify-center gap-2">
            <Switch
              id="inspirations-favorites-only"
              checked={favoritesOnly}
              onCheckedChange={(next) => {
                setFavoritesOnly(next);
                setVisibleCount(BATCH_SIZE);
              }}
            />
            <Label
              htmlFor="inspirations-favorites-only"
              className="flex cursor-pointer items-center gap-1.5 text-sm font-normal text-muted-foreground"
            >
              <StarIcon
                className="size-3.5 fill-amber-400 text-amber-400"
                aria-hidden
              />
              Show favorites only
              <span className="tabular-nums">({favoriteCount})</span>
            </Label>
          </div>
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
            {favoritesOnly && dropdownFiltered.length > 0
              ? "No favorites match these filters yet."
              : "No inspirations match these filters."}
          </p>
        </div>
      ) : (
        <>
          <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {visible.map((item) => (
              <li key={item.id} className="min-w-0">
                <InspirationCard
                  item={item}
                  canStar={canStar}
                  onToggleStar={toggleStar}
                />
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
