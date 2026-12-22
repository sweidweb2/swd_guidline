"use client";

import { useSyncExternalStore, type ReactNode } from "react";

import { LoadMore } from "@/components/content/load-more";
import { useIncrementalList } from "@/hooks/use-incremental-list";
import { distributeIntoColumns } from "@/lib/inspiration-images/masonry";
import { cn } from "@/lib/utils";

/** Tiles rendered per page; more load as the user scrolls. */
export const MASONRY_PAGE_SIZE = 24;

export type MasonryItem = {
  key: string;
  /** height / width of the tile, used to balance the columns. */
  heightRatio: number;
  node: ReactNode;
};

// Tailwind breakpoints: 1 column, 2 from `sm`, 3 from `lg` (and 4 from
// `xl` for boards that allow it).
const QUERIES = [
  { query: "(min-width: 1280px)", columns: 4 },
  { query: "(min-width: 1024px)", columns: 3 },
  { query: "(min-width: 640px)", columns: 2 },
] as const;

function subscribe(onChange: () => void) {
  const lists = QUERIES.map(({ query }) => window.matchMedia(query));
  lists.forEach((list) => list.addEventListener("change", onChange));
  return () =>
    lists.forEach((list) => list.removeEventListener("change", onChange));
}

function getColumns() {
  return (
    QUERIES.find(({ query }) => window.matchMedia(query).matches)?.columns ?? 1
  );
}

/**
 * The server can't know the screen width: it (and hydration) render every
 * layout, and CSS shows the one that fits. Afterwards only the real one is
 * rendered, under the same key, so its tiles neither move nor remount.
 */
const getServerColumns = () => null;

/** Layouts by the most columns a board allows (3 by default, or 4). */
const LAYOUTS = {
  3: [
    { columns: 1, className: "flex sm:hidden" },
    { columns: 2, className: "hidden sm:flex lg:hidden" },
    { columns: 3, className: "hidden lg:flex" },
  ],
  4: [
    { columns: 1, className: "flex sm:hidden" },
    { columns: 2, className: "hidden sm:flex lg:hidden" },
    { columns: 3, className: "hidden lg:flex xl:hidden" },
    { columns: 4, className: "hidden xl:flex" },
  ],
} as const;

/**
 * Masonry board: each tile goes to the shortest column, so the order reads
 * left-to-right and every column is used (unlike CSS `columns`).
 * Long boards render a page of tiles at a time (more load near the bottom),
 * so hundreds of items don't all sit in the DOM. Placement is greedy, so
 * earlier tiles never move when the next page arrives. Change `resetKey`
 * when the filter changes to start again from the first page.
 */
export function Masonry({
  items,
  pageSize = MASONRY_PAGE_SIZE,
  resetKey,
  itemLabel,
  maxColumns = 3,
}: {
  items: MasonryItem[];
  pageSize?: number;
  resetKey?: string;
  /** Plural noun for the "Show more" button, e.g. "images". */
  itemLabel?: string;
  /** Most columns on wide screens: 3, or 4 from `xl` for full-width pages. */
  maxColumns?: 3 | 4;
}) {
  const { shown, remaining, showMore } = useIncrementalList({
    total: items.length,
    pageSize,
    resetKey,
  });
  const columnCount = useSyncExternalStore<number | null>(
    subscribe,
    getColumns,
    getServerColumns,
  );
  const page = items.slice(0, shown);
  const all: readonly { columns: number; className: string }[] =
    LAYOUTS[maxColumns];
  const columns =
    columnCount === null ? null : Math.min(columnCount, maxColumns);
  const layouts =
    columns === null ? all : all.filter((l) => l.columns === columns);

  return (
    <div className="flex flex-col gap-4 sm:gap-5 lg:gap-6">
      {layouts.map((layout) => (
        <div
          key={layout.columns}
          className={cn(
            "items-start gap-4 sm:gap-5 lg:gap-6",
            columns === null ? layout.className : "flex",
          )}
        >
          {distributeIntoColumns(
            page,
            layout.columns,
            (i) => i.heightRatio,
          ).map((column, index) => (
            <ul
              key={index}
              className="flex min-w-0 flex-1 flex-col gap-4 sm:gap-5 lg:gap-6"
            >
              {column.map((item) => (
                <li key={item.key}>{item.node}</li>
              ))}
            </ul>
          ))}
        </div>
      ))}
      <LoadMore
        remaining={remaining}
        shown={shown}
        onLoadMore={showMore}
        label={itemLabel}
      />
    </div>
  );
}
