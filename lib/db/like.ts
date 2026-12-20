/** `%query%` for ILIKE, with LIKE wildcards escaped so they match literally. */
export function likePattern(query: string): string {
  return `%${query.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
}

/**
 * Search term → a quoted PostgREST value for an `or()` ilike filter:
 * LIKE wildcards escaped (so "50%" is literal), then quoted so commas and
 * parentheses can't break the filter. Inside quotes PostgREST unescapes
 * backslashes once, so they're doubled first.
 */
export function orLikeValue(query: string): string {
  return `"${likePattern(query).replace(/\\/g, "\\\\").replace(/"/g, '\\"')}"`;
}

/** `col1.ilike.<v>,col2.ilike.<v>,…` for PostgREST `or()`. */
export function orIlike(columns: readonly string[], query: string): string {
  const value = orLikeValue(query);
  return columns.map((column) => `${column}.ilike.${value}`).join(",");
}
