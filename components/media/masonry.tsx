"use client";

import { useSyncExternalStore, type ReactNode } from "react";

import { distributeIntoColumns } from "@/lib/inspiration-images/masonry";

export type MasonryItem = {
  key: string;
  /** height / width of the tile, used to balance the columns. */
  heightRatio: number;
  node: ReactNode;
};

// Tailwind breakpoints: 1 column, 2 from `sm`, 3 from `lg`.
const QUERIES = [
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

/** Server render assumes desktop; phones re-render right after hydration. */
const getServerColumns = () => 3;

/**
 * Masonry board: each tile goes to the shortest column, so the order reads
 * left-to-right and every column is used (unlike CSS `columns`).
 */
export function Masonry({ items }: { items: MasonryItem[] }) {
  const columnCount = useSyncExternalStore(
    subscribe,
    getColumns,
    getServerColumns,
  );
  const columns = distributeIntoColumns(
    items,
    columnCount,
    (i) => i.heightRatio,
  );

  return (
    <div className="flex items-start gap-4 sm:gap-5 lg:gap-6">
      {columns.map((column, index) => (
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
  );
}
