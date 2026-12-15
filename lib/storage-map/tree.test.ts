import { describe, expect, it } from "vitest";

import { folderPurpose } from "@/constants/storage-map";
import { allFolderPaths, buildStorageTree } from "@/lib/storage-map/tree";

const U = "11111111-1111-1111-1111-111111111111";
const P = "22222222-2222-2222-2222-222222222222";

const row = (name: string, size = 10, inUse: boolean | null = true) => ({
  bucketId: "b",
  name,
  size,
  createdAt: "2026-12-15T00:00:00Z",
  inUse,
});

describe("buildStorageTree", () => {
  it("nests folders, sorts and rolls up totals", () => {
    const tree = buildStorageTree([
      row(`pricings/${U}/${P}/b.pdf`, 30),
      row(`pricings/${U}/${P}/a.pdf`, 20, false),
      row("root.txt", 5),
    ]);
    expect(tree.fileCount).toBe(3);
    expect(tree.bytes).toBe(55);
    expect(tree.unusedCount).toBe(1);
    expect(tree.files.map((f) => f.name)).toEqual(["root.txt"]);

    const pricing = tree.folders[0].folders[0].folders[0];
    expect(pricing.path).toBe(`pricings/${U}/${P}`);
    expect(pricing.segments).toEqual(["pricings", U, P]);
    expect(pricing.files.map((f) => f.name)).toEqual(["a.pdf", "b.pdf"]);
    expect(tree.folders[0].bytes).toBe(50);
  });

  it("keeps empty folders but not their placeholder file", () => {
    const tree = buildStorageTree([row("empty/.emptyFolderPlaceholder", 0)]);
    expect(tree.folders[0].name).toBe("empty");
    expect(tree.fileCount).toBe(0);
  });

  it("lists every folder path", () => {
    const tree = buildStorageTree([row("a/b/c.png"), row("d/e.png")]);
    expect(allFolderPaths(tree)).toEqual(["a", "a/b", "d"]);
  });
});

describe("folderPurpose", () => {
  it("describes known folders by depth", () => {
    expect(folderPurpose("pricing-files", ["pricings"])).toMatch(/owner/);
    expect(folderPurpose("pricing-files", ["pricings", U])).toMatch(/user id/);
    expect(folderPurpose("pricing-files", ["pricings", U, P])).toMatch(
      /pricing id/,
    );
    expect(folderPurpose("project-images", ["projects"])).toMatch(/project/);
    expect(folderPurpose("pricing-files", ["covers"])).toMatch(/cover/);
    expect(folderPurpose("pricing-files", ["covers", U])).toMatch(/covers/);
    expect(folderPurpose("pricing-files", ["covers", U, P])).toBeNull();
  });
  it("returns null for unknown folders and buckets", () => {
    expect(folderPurpose("project-images", ["other"])).toBeNull();
    expect(folderPurpose("nope", ["x"])).toBeNull();
  });
});
