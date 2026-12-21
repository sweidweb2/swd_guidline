import { describe, expect, it } from "vitest";

import { moveItem, withPositions } from "@/lib/concepts/reorder";

describe("moveItem", () => {
  const list = ["a", "b", "c", "d"];

  it("moves forward and backward", () => {
    expect(moveItem(list, 0, 2)).toEqual(["b", "c", "a", "d"]);
    expect(moveItem(list, 3, 0)).toEqual(["d", "a", "b", "c"]);
  });

  it("clamps out-of-range indexes and never mutates the input", () => {
    expect(moveItem(list, 1, 99)).toEqual(["a", "c", "d", "b"]);
    expect(moveItem(list, -5, 1)).toEqual(["b", "a", "c", "d"]);
    expect(list).toEqual(["a", "b", "c", "d"]);
  });

  it("returns a copy when nothing moves", () => {
    const same = moveItem(list, 2, 2);
    expect(same).toEqual(list);
    expect(same).not.toBe(list);
    expect(moveItem([], 0, 1)).toEqual([]);
  });
});

describe("withPositions", () => {
  it("numbers items 1..n and keeps unchanged items", () => {
    const a = { id: "a", order: 1 };
    const b = { id: "b", order: 5 };
    const c = { id: "c", order: 2 };
    const result = withPositions([a, c, b]);
    expect(result.map((x) => x.order)).toEqual([1, 2, 3]);
    expect(result[0]).toBe(a);
    expect(result[1]).toBe(c);
    expect(result[2]).not.toBe(b);
  });
});
