/**
 * A4 layout shared by the on-screen CV sheets and the PDF export, so a
 * page on screen holds what a page of the PDF holds.
 * 1pt = 4/3 px at 96 dpi.
 */
const PT = 4 / 3;

export const A4 = {
  /** 210 × 297 mm in points (PDF) and CSS px (screen). */
  widthPt: 595.28,
  heightPt: 841.89,
  widthPx: 794,
  heightPx: 1123,
  /** Page margins: [horizontal, vertical] in points. */
  marginXPt: 40,
  marginYPt: 44,
} as const;

export const A4_PX = {
  marginX: Math.round(A4.marginXPt * PT), // 53
  marginY: Math.round(A4.marginYPt * PT), // 59
  get contentWidth() {
    return A4.widthPx - 2 * this.marginX; // 688
  },
  get contentHeight() {
    return A4.heightPx - 2 * this.marginY; // 1005
  },
} as const;

/** Text sizes in points; the screen uses the same values × 4/3. */
export const CV_TYPE = {
  bodyPt: 10.5,
  namePt: 24,
  jobPt: 13,
  contactPt: 9.5,
  sectionTitlePt: 10,
} as const;

export const ptToPx = (pt: number) => Math.round(pt * PT * 10) / 10;

export type PageBlock = {
  /** Space above the block when it isn't first on its page (px). */
  gap: number;
  /** Keep on the same page as the next block (section titles). */
  keepWithNext?: boolean;
};

/**
 * Splits blocks into pages of at most `pageHeight` px. Blocks are never
 * split; a block taller than a page gets a page of its own (and is cut).
 * A section title moves to the next page rather than end a page alone.
 */
export function paginate(
  blocks: PageBlock[],
  heights: number[],
  pageHeight: number,
): number[][] {
  const pages: number[][] = [[]];
  let used = 0;

  for (let i = 0; i < blocks.length; i++) {
    const block = blocks[i]!;
    const height = heights[i] ?? 0;
    const gap = used === 0 ? 0 : block.gap;
    let need = gap + height;

    const next = blocks[i + 1];
    if (block.keepWithNext && next) {
      const withNext = need + next.gap + (heights[i + 1] ?? 0);
      // Only worth keeping together if both fit on a fresh page.
      if (height + next.gap + (heights[i + 1] ?? 0) <= pageHeight) {
        need = withNext;
      }
    }

    if (used > 0 && used + need > pageHeight) {
      pages.push([]);
      used = 0;
    }
    pages[pages.length - 1]!.push(i);
    used += (used === 0 ? 0 : block.gap) + height;
  }

  return pages;
}

/** Long unbroken tokens (URLs…) get soft breaks so they wrap in the PDF. */
export function softBreakLongWords(text: string, max = 28): string {
  return text.replace(new RegExp(`\\S{${max + 1},}`, "g"), (word) =>
    word.replace(new RegExp(`(.{${max}})`, "g"), "$1​"),
  );
}
