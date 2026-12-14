import { describe, expect, it } from "vitest";

import { distributeIntoColumns } from "@/lib/inspiration-images/masonry";

const h = (n: number) => n;

describe("distributeIntoColumns", () => {
  it("fills every column before stacking (equal heights)", () => {
    expect(distributeIntoColumns([1, 1, 1, 1], 3, h)).toEqual([
      [1, 1],
      [1],
      [1],
    ]);
  });

  it("puts the next item in the shortest column", () => {
    // Column 0 gets a tall item, so the 4th item goes to column 1.
    const items = [
      { id: "a", h: 2 },
      { id: "b", h: 1 },
      { id: "c", h: 1.5 },
      { id: "d", h: 1 },
    ];
    const cols = distributeIntoColumns(items, 3, (i) => i.h);
    expect(cols.map((c) => c.map((i) => i.id))).toEqual([
      ["a"],
      ["b", "d"],
      ["c"],
    ]);
  });

  it("keeps order in a single column", () => {
    expect(distributeIntoColumns([1, 2, 3], 1, h)).toEqual([[1, 2, 3]]);
  });

  it("treats invalid counts as one column and handles no items", () => {
    expect(distributeIntoColumns([1, 2], 0, h)).toEqual([[1, 2]]);
    expect(distributeIntoColumns([], 3, h)).toEqual([[], [], []]);
  });
});
