/**
 * Splits items into `columnCount` columns, each item going to the currently
 * shortest column (ties → leftmost). Heights are relative (height / width),
 * so the reading order stays left-to-right like a Pinterest board.
 */
export function distributeIntoColumns<T>(
  items: readonly T[],
  columnCount: number,
  heightOf: (item: T) => number,
): T[][] {
  const count = Math.max(1, Math.floor(columnCount));
  const columns: T[][] = Array.from({ length: count }, () => []);
  const heights = new Array<number>(count).fill(0);
  for (const item of items) {
    let target = 0;
    for (let i = 1; i < count; i++) {
      // Small epsilon so float noise doesn't skip the leftmost column.
      if (heights[i] < heights[target] - 1e-9) target = i;
    }
    columns[target].push(item);
    heights[target] += heightOf(item);
  }
  return columns;
}
