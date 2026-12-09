import { describe, expect, it } from "vitest";

import {
  buildTree,
  depthOf,
  descendantIds,
  pathOf,
  subtreeHeight,
} from "@/lib/standards/tree";
import type { Standard } from "@/types/standard";

const s = (
  id: string,
  name: string,
  parentId: string | null = null,
): Standard => ({
  id,
  name,
  parentId,
  platform: null,
  hours: null,
  minHours: null,
  maxHours: null,
  note: null,
});
const list = [
  s("w", "Websites"),
  s("l", "Landing page", "w"),
  s("b", "Blog", "w"),
  s("o", "One-pager", "l"),
  s("e", "E-commerce"),
  s("x", "Orphan", "missing"),
];

describe("standards tree", () => {
  it("nests and sorts by name, orphans become roots", () => {
    const tree = buildTree(list);
    expect(tree.map((n) => n.name)).toEqual([
      "E-commerce",
      "Orphan",
      "Websites",
    ]);
    const websites = tree[2]!;
    expect(websites.children.map((n) => n.name)).toEqual([
      "Blog",
      "Landing page",
    ]);
    expect(websites.children[1]!.children[0]).toMatchObject({
      name: "One-pager",
      depth: 3,
    });
  });

  it("finds descendants, depth, height and path", () => {
    expect([...descendantIds(list, "w")].sort()).toEqual(["b", "l", "o"]);
    expect(depthOf(list, "o")).toBe(3);
    expect(depthOf(list, null)).toBe(0);
    expect(subtreeHeight(list, "w")).toBe(3);
    expect(pathOf(list, "o")).toBe("Websites › Landing page › One-pager");
  });
});
