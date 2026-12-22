/**
 * The markdown "Highlight" action (`==text==`), made safe for any selection.
 *
 * Wrapping the raw selection in `==` breaks easily: across paragraphs, list
 * items or headings the two markers end up in different blocks (nothing is
 * highlighted and stray `==` show); before a "- " or "## " the marker breaks
 * the list or heading; cutting into **bold**, a link or `code` leaves
 * markers the renderer can't pair; overlapping an existing highlight nests
 * `====`. So this:
 *  - highlights each line (and each table cell) on its own, after its list /
 *    heading / quote / task markers, and skips code blocks, blank lines and
 *    table separator rows;
 *  - widens an edge that falls inside code, a link, or across the edge of
 *    bold / italic / strikethrough, to take in the whole thing;
 *  - merges with highlights it touches instead of nesting them;
 *  - removes the highlight when the selection (or the caret) is inside one.
 */
import type { MarkdownEdit } from "@/lib/markdown/edit";

const MARK = "==";

type Span = { start: number; end: number; kind: SpanKind };
type SpanKind = "code" | "link" | "highlight" | "emphasis";

/** Inline constructs in one line, by kind (positions within `text`). */
const PATTERNS: { kind: SpanKind; re: RegExp }[] = [
  { kind: "code", re: /(`+)[^`]*?\1/g },
  { kind: "link", re: /!?\[[^\]\n]*\]\([^)\n]*\)/g },
  { kind: "highlight", re: /==(?=\S)(?:(?!==).)*?\S==/g },
  { kind: "emphasis", re: /\*\*(?=\S)[^\n]*?\S\*\*|__(?=\S)[^\n]*?\S__/g },
  { kind: "emphasis", re: /~~(?=\S)[^\n]*?\S~~/g },
  {
    kind: "emphasis",
    re: /(?<![*\w])\*(?=[^\s*])[^*\n]*?[^\s*]\*(?!\*)|(?<![_\w])_(?=\S)[^_\n]*?\S_(?![_\w])/g,
  },
];

function findSpans(line: string, offset: number): Span[] {
  const spans: Span[] = [];
  const taken: [number, number][] = [];
  for (const { kind, re } of PATTERNS) {
    re.lastIndex = 0;
    for (let m = re.exec(line); m; m = re.exec(line)) {
      const start = m.index;
      const end = start + m[0].length;
      // Code wins over everything inside it.
      if (taken.some(([s, e]) => start >= s && end <= e)) continue;
      spans.push({ start: offset + start, end: offset + end, kind });
      if (kind === "code") taken.push([start, end]);
    }
  }
  return spans;
}

/** Block markers at the start of a line: quote, list, task, heading. */
const LINE_PREFIX =
  /^(?:\s*>\s?)*\s*(?:(?:[-*+]|\d{1,9}[.)])\s+(?:\[[ xX]\]\s+)?|#{1,6}\s+)?/;
const FENCE = /^\s{0,3}(`{3,}|~{3,})/;
const TABLE_SEPARATOR = /^\s*\|?\s*:?-{1,}:?\s*(\|\s*:?-{1,}:?\s*)*\|?\s*$/;

type Line = { start: number; end: number; text: string; inCode: boolean };

function linesOf(value: string): Line[] {
  const lines: Line[] = [];
  let fence: string | null = null;
  let at = 0;
  for (const text of value.split("\n")) {
    const match = text.match(FENCE);
    let inCode = fence !== null;
    if (match) {
      const marker = match[1]!;
      if (fence === null) {
        fence = marker;
        inCode = true;
      } else if (marker[0] === fence[0] && marker.length >= fence.length) {
        fence = null;
        inCode = true;
      }
    }
    lines.push({ start: at, end: at + text.length, text, inCode });
    at += text.length + 1;
  }
  return lines;
}

/** Where text can be highlighted on a line: after its markers / per cell. */
function segmentsOf(line: Line): [number, number][] {
  if (line.inCode || !line.text.trim()) return [];
  if (/^\s*\|/.test(line.text)) {
    if (TABLE_SEPARATOR.test(line.text)) return [];
    const cells: [number, number][] = [];
    let cellStart = -1;
    for (let i = 0; i < line.text.length; i += 1) {
      if (line.text[i] === "|" && line.text[i - 1] !== "\\") {
        if (cellStart >= 0) cells.push([cellStart, i]);
        cellStart = i + 1;
      }
    }
    if (cellStart >= 0 && cellStart < line.text.length) {
      cells.push([cellStart, line.text.length]);
    }
    return cells.map(([s, e]) => [line.start + s, line.start + e]);
  }
  const prefix = line.text.match(LINE_PREFIX)?.[0].length ?? 0;
  return [[line.start + prefix, line.end]];
}

/** Moves the edges out of code / links and across emphasis edges. */
function snap(from: number, to: number, spans: Span[]): [number, number] {
  let s = from;
  let e = to;
  for (let changed = true; changed; ) {
    changed = false;
    for (const span of spans) {
      const startInside = s > span.start && s < span.end;
      const endInside = e > span.start && e < span.end;
      if (!startInside && !endInside) continue;
      // Both edges inside one bold/italic/strike: highlight inside it.
      if (span.kind === "emphasis" && startInside && endInside) continue;
      if (startInside) s = span.start;
      if (endInside) e = span.end;
      changed = true;
    }
  }
  return [s, e];
}

type Replacement = { from: number; to: number; insert: string };

function trimRange(value: string, from: number, to: number): [number, number] {
  let s = from;
  let e = to;
  while (s < e && /\s/.test(value[s]!)) s += 1;
  while (e > s && /\s/.test(value[e - 1]!)) e -= 1;
  return [s, e];
}

/** Applies non-overlapping replacements (sorted) to one region. */
function build(value: string, reps: Replacement[]) {
  const from = reps[0]!.from;
  const to = reps[reps.length - 1]!.to;
  let insert = "";
  let at = from;
  for (const r of reps) {
    insert += value.slice(at, r.from) + r.insert;
    at = r.to;
  }
  insert += value.slice(at, to);
  return { from, to, insert };
}

function unwrap(value: string, span: Span): MarkdownEdit {
  const inner = value.slice(span.start + MARK.length, span.end - MARK.length);
  return {
    from: span.start,
    to: span.end,
    insert: inner,
    selectFrom: span.start,
    selectTo: span.start + inner.length,
  };
}

/**
 * Toggles `==highlight==` on the selection `start`–`end` of `value` (see
 * the module comment). With nothing selected it removes the highlight
 * around the caret, or inserts `==text==` with "text" selected.
 */
export function toggleHighlight(
  value: string,
  start: number,
  end: number,
): MarkdownEdit {
  const lines = linesOf(value);
  const touched = lines.filter((l) => l.end >= start && l.start <= end);

  // Inside one existing highlight (markers included) → remove it.
  if (touched.length === 1) {
    const line = touched[0]!;
    const inside = line.inCode
      ? undefined
      : findSpans(line.text, line.start).find(
          (s) => s.kind === "highlight" && start >= s.start && end <= s.end,
        );
    if (inside) return unwrap(value, inside);
  }

  if (start === end) {
    const placeholder = "text";
    const insert = `${MARK}${placeholder}${MARK}`;
    return {
      from: start,
      to: end,
      insert,
      selectFrom: start + MARK.length,
      selectTo: start + MARK.length + placeholder.length,
    };
  }

  const reps: Replacement[] = [];
  for (const line of touched) {
    const spans = findSpans(line.text, line.start);
    for (const [segStart, segEnd] of segmentsOf(line)) {
      const clippedStart = Math.max(start, segStart);
      const clippedEnd = Math.min(end, segEnd);
      if (clippedStart >= clippedEnd) continue;
      const segSpans = spans.filter(
        (s) => s.start >= segStart && s.end <= segEnd,
      );
      let [s, e] = trimRange(value, clippedStart, clippedEnd);
      if (s >= e) continue;
      [s, e] = snap(s, e, segSpans);
      // Merge with highlights it touches: drop their markers.
      const merged = segSpans.filter(
        (h) => h.kind === "highlight" && h.start >= s && h.end <= e,
      );
      let text = "";
      let at = s;
      for (const h of merged) {
        text += value.slice(at, h.start);
        text += value.slice(h.start + MARK.length, h.end - MARK.length);
        at = h.end;
      }
      text += value.slice(at, e);
      if (!text.trim()) continue;
      reps.push({ from: s, to: e, insert: `${MARK}${text}${MARK}` });
    }
  }

  // Nothing highlightable (e.g. only a code block was selected).
  if (reps.length === 0) {
    return {
      from: start,
      to: end,
      insert: value.slice(start, end),
      selectFrom: start,
      selectTo: end,
    };
  }

  const { from, to, insert } = build(value, reps);
  // Select from the first highlighted text to the end of the last one.
  const first = reps[0]!;
  const last = reps[reps.length - 1]!;
  const growth = reps.reduce(
    (n, r) => n + r.insert.length - (r.to - r.from),
    0,
  );
  return {
    from,
    to,
    insert,
    selectFrom: first.from + MARK.length,
    selectTo: last.to + growth - MARK.length,
  };
}
