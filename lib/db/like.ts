/** `%query%` for ILIKE, with LIKE wildcards escaped so they match literally. */
export function likePattern(query: string): string {
  return `%${query.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
}
