import { AUTO_TITLE_WORDS, RESEARCH_LIMITS } from "@/constants/researches";

/**
 * Rough plain text of markdown (for titles, excerpts and snippets only — the
 * page renders markdown properly): drops syntax, keeps the words.
 */
export function markdownToPlain(markdown: string): string {
  return markdown
    .replace(/```[\s\S]*?```/g, (block) => block.replace(/```\w*/g, " "))
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/^\s{0,3}(#{1,6}|>|[-*+]|\d+\.)\s+/gm, "")
    .replace(/^\s*[-*_]{3,}\s*$/gm, " ")
    .replace(/==([^=\n]+?)==/g, "$1")
    .replace(/[*_~`|]+/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Title from the first few words of the text, used when none is typed.
 * Adds "…" when the text goes on; never longer than the title limit.
 */
export function autoTitle(
  text: string,
  words: number = AUTO_TITLE_WORDS,
): string {
  const all = text.replace(/\s+/g, " ").trim().split(" ").filter(Boolean);
  if (all.length === 0) return "";
  let title = all.slice(0, words).join(" ");
  const max = RESEARCH_LIMITS.titleMax;
  if (title.length > max) title = title.slice(0, max - 1).trimEnd();
  // Drop trailing punctuation before adding the ellipsis.
  if (all.length > words || title.length < all.join(" ").length) {
    title = `${title.replace(/[\s,.;:!?-]+$/, "")}…`;
  }
  return title.slice(0, max);
}

/**
 * A short piece of `text` around the first match of `query` (case-
 * insensitive), cut at word boundaries with "…" on cut sides. Falls back to
 * the start of the text when there's no match.
 */
export function makeSnippet(text: string, query: string, radius: number) {
  const flat = text.replace(/\s+/g, " ").trim();
  const at = query ? flat.toLowerCase().indexOf(query.toLowerCase()) : -1;
  if (at < 0) {
    if (flat.length <= radius * 2) return flat;
    const cut = flat.slice(0, radius * 2);
    const space = cut.lastIndexOf(" ");
    return `${(space > radius ? cut.slice(0, space) : cut).trimEnd()}…`;
  }

  let start = Math.max(0, at - radius);
  let end = Math.min(flat.length, at + query.length + radius);
  if (start > 0) {
    const space = flat.indexOf(" ", start);
    if (space !== -1 && space < at) start = space + 1;
  }
  if (end < flat.length) {
    const space = flat.lastIndexOf(" ", end);
    if (space > at + query.length) end = space;
  }
  return `${start > 0 ? "…" : ""}${flat.slice(start, end)}${end < flat.length ? "…" : ""}`;
}

export type HighlightPart = { text: string; match: boolean };

/** Splits `text` into parts, marking every case-insensitive hit of `query`. */
export function highlightParts(text: string, query: string): HighlightPart[] {
  const q = query.trim();
  if (!q) return [{ text, match: false }];
  const lower = text.toLowerCase();
  const needle = q.toLowerCase();
  const parts: HighlightPart[] = [];
  let from = 0;
  for (;;) {
    const at = lower.indexOf(needle, from);
    if (at === -1) break;
    if (at > from) parts.push({ text: text.slice(from, at), match: false });
    parts.push({ text: text.slice(at, at + needle.length), match: true });
    from = at + needle.length;
  }
  if (from < text.length) parts.push({ text: text.slice(from), match: false });
  return parts.length > 0 ? parts : [{ text, match: false }];
}

/** True when `query` appears in the title or category (case-insensitive). */
export function matchesTitleOrCategory(
  research: { title: string; category: string },
  query: string,
): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  return (
    research.title.toLowerCase().includes(q) ||
    research.category.toLowerCase().includes(q)
  );
}

/** Distinct categories (first spelling wins), alphabetically. */
export function researchCategories(
  researches: { category: string }[],
): string[] {
  const seen = new Map<string, string>();
  for (const r of researches) {
    const name = r.category.trim();
    if (!seen.has(name.toLowerCase())) seen.set(name.toLowerCase(), name);
  }
  return [...seen.values()].sort((a, b) =>
    a.localeCompare(b, "en", { sensitivity: "base" }),
  );
}
