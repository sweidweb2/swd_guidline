"use client";

import { startTransition, useCallback, useState } from "react";

/**
 * Renders a long list a page at a time: starts with `pageSize` items and
 * grows by `pageSize` on `showMore()` (wired to a sentinel near the bottom).
 * Changing `resetKey` (e.g. the active filter) starts again from one page,
 * without remounting the list.
 */
export function useIncrementalList({
  total,
  pageSize,
  resetKey = "",
}: {
  total: number;
  pageSize: number;
  resetKey?: string;
}) {
  const [state, setState] = useState({ key: resetKey, count: pageSize });
  // Reset when the filter changes (adjusting state while rendering).
  if (state.key !== resetKey) setState({ key: resetKey, count: pageSize });
  const count = state.key === resetKey ? state.count : pageSize;

  const showMore = useCallback(() => {
    // Rendering the next page is not urgent: keep scrolling / typing smooth.
    startTransition(() =>
      setState((s) => ({ ...s, count: s.count + pageSize })),
    );
  }, [pageSize]);

  const shown = Math.min(count, total);
  return { shown, remaining: total - shown, showMore };
}
