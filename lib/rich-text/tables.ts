/** Most columns a rich-text table may have (enforced in the editor and on save). */
export const MAX_TABLE_COLUMNS = 4;

const ROW = /<tr\b[^>]*>([\s\S]*?)<\/tr>/gi;
const CELL = /<t[hd]\b([^>]*)>/gi;
const COLSPAN = /\bcolspan\s*=\s*["']?(\d+)/i;

/** Widest table row in the HTML, counting colspans. 0 when there's no table. */
export function maxTableColumns(html: string): number {
  let widest = 0;
  for (const [, row] of html.matchAll(ROW)) {
    let columns = 0;
    for (const [, attrs] of row.matchAll(CELL)) {
      const span = Number(COLSPAN.exec(attrs)?.[1] ?? 1);
      columns += Number.isFinite(span) && span > 0 ? span : 1;
    }
    widest = Math.max(widest, columns);
  }
  return widest;
}

export function tablesFit(html: string): boolean {
  return maxTableColumns(html) <= MAX_TABLE_COLUMNS;
}
