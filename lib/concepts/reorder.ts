/**
 * Pure helpers for reordering a list in place on the page (drag and drop,
 * keyboard moves). The database does the same shift in move_concept().
 */

/** A copy of `items` with the item at `from` moved to `to` (both clamped). */
export function moveItem<T>(
  items: readonly T[],
  from: number,
  to: number,
): T[] {
  const next = items.slice();
  if (items.length === 0) return next;
  const last = items.length - 1;
  const src = Math.min(Math.max(from, 0), last);
  const dest = Math.min(Math.max(to, 0), last);
  if (src === dest) return next;
  const [item] = next.splice(src, 1);
  next.splice(dest, 0, item as T);
  return next;
}

/**
 * Positions 1..n in list order. Items already in the right place are kept
 * as-is (same object), so memoized cards don't re-render.
 */
export function withPositions<T extends { order: number }>(
  items: readonly T[],
): T[] {
  return items.map((item, index) =>
    item.order === index + 1 ? item : { ...item, order: index + 1 },
  );
}
