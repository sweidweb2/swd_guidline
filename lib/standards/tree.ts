import type { Standard, StandardNode } from "@/types/standard";

const byName = (a: Standard, b: Standard) =>
  a.name.localeCompare(b.name, "en", { sensitivity: "base" });

/**
 * Nests standards under their parents (sorted by name at each level).
 * A standard whose parent is missing is shown as a root.
 */
export function buildTree(standards: Standard[]): StandardNode[] {
  const ids = new Set(standards.map((s) => s.id));
  const children = new Map<string | null, Standard[]>();
  for (const s of standards) {
    const key = s.parentId && ids.has(s.parentId) ? s.parentId : null;
    children.set(key, [...(children.get(key) ?? []), s]);
  }
  const seen = new Set<string>();
  const build = (parent: string | null, depth: number): StandardNode[] =>
    (children.get(parent) ?? [])
      .filter((s) => !seen.has(s.id) && seen.add(s.id))
      .sort(byName)
      .map((s) => ({ ...s, depth, children: build(s.id, depth + 1) }));
  return build(null, 1);
}

/** All ids under `id` (not including it). */
export function descendantIds(standards: Standard[], id: string): Set<string> {
  const out = new Set<string>();
  const stack = [id];
  while (stack.length) {
    const current = stack.pop()!;
    for (const s of standards) {
      if (s.parentId === current && !out.has(s.id)) {
        out.add(s.id);
        stack.push(s.id);
      }
    }
  }
  return out;
}

/** Level of a standard (root = 1). */
export function depthOf(standards: Standard[], id: string | null): number {
  let depth = 0;
  let current = id;
  const byId = new Map(standards.map((s) => [s.id, s]));
  while (current && depth < 50) {
    depth++;
    current = byId.get(current)?.parentId ?? null;
  }
  return depth;
}

/** Levels in the subtree rooted at `id` (a leaf = 1). */
export function subtreeHeight(standards: Standard[], id: string): number {
  const kids = standards.filter((s) => s.parentId === id);
  return 1 + Math.max(0, ...kids.map((k) => subtreeHeight(standards, k.id)));
}

/** "Websites › Landing page" path of a standard. */
export function pathOf(standards: Standard[], id: string): string {
  const byId = new Map(standards.map((s) => [s.id, s]));
  const names: string[] = [];
  let current: string | null = id;
  while (current && names.length < 50) {
    const s = byId.get(current);
    if (!s) break;
    names.unshift(s.name);
    current = s.parentId;
  }
  return names.join(" › ");
}
