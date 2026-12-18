/**
 * Pure helpers behind the markdown toolbar: each returns the range to
 * replace, the text to insert and where the selection should end up.
 */

export type MarkdownEdit = {
  /** Range of the current value to replace. */
  from: number;
  to: number;
  insert: string;
  /** Selection after the edit (absolute positions in the new value). */
  selectFrom: number;
  selectTo: number;
};

/**
 * Wraps the selection in `before`/`after` (e.g. `**`), or unwraps it when
 * it's already wrapped. With nothing selected, inserts the markers around
 * `placeholder` and selects it.
 */
export function wrapSelection(
  value: string,
  start: number,
  end: number,
  before: string,
  after: string = before,
  placeholder = "text",
): MarkdownEdit {
  const selected = value.slice(start, end);

  // Markers just outside the selection → remove them.
  if (
    start >= before.length &&
    value.slice(start - before.length, start) === before &&
    value.slice(end, end + after.length) === after
  ) {
    return {
      from: start - before.length,
      to: end + after.length,
      insert: selected,
      selectFrom: start - before.length,
      selectTo: end - before.length,
    };
  }
  // Markers inside the selection → remove them.
  if (
    selected.length >= before.length + after.length &&
    selected.startsWith(before) &&
    selected.endsWith(after)
  ) {
    const inner = selected.slice(before.length, selected.length - after.length);
    return {
      from: start,
      to: end,
      insert: inner,
      selectFrom: start,
      selectTo: start + inner.length,
    };
  }

  // Keep surrounding spaces outside the markers ("**word** " not "**word **").
  const lead = selected.match(/^\s*/)?.[0] ?? "";
  const trail = selected.slice(lead.length).match(/\s*$/)?.[0] ?? "";
  const core =
    selected.slice(lead.length, selected.length - trail.length) || placeholder;
  const insert = `${lead}${before}${core}${after}${trail}`;
  const coreStart = start + lead.length + before.length;
  return {
    from: start,
    to: end,
    insert,
    selectFrom: coreStart,
    selectTo: coreStart + core.length,
  };
}

/**
 * Adds `prefix` to every selected line (or the caret's line), or removes it
 * when all of them already have it. `numbered` counts 1., 2., 3. …
 */
export function prefixLines(
  value: string,
  start: number,
  end: number,
  prefix: string,
  numbered = false,
): MarkdownEdit {
  const from = value.lastIndexOf("\n", start - 1) + 1;
  const nextBreak = value.indexOf(
    "\n",
    end > start && value[end - 1] === "\n" ? end - 1 : end,
  );
  const to = nextBreak === -1 ? value.length : nextBreak;
  const lines = value.slice(from, to).split("\n");

  const pattern = numbered ? /^\d+\.\s/ : null;
  const has = (line: string) =>
    pattern ? pattern.test(line) : line.startsWith(prefix);
  const remove = lines.every((line) => line.trim() === "" || has(line));

  let n = 0;
  const next = lines.map((line) => {
    if (remove)
      return pattern
        ? line.replace(pattern, "")
        : line.startsWith(prefix)
          ? line.slice(prefix.length)
          : line;
    if (line.trim() === "" && lines.length > 1) return line;
    n += 1;
    // Headings replace an existing heading level instead of stacking.
    const base = prefix.startsWith("#") ? line.replace(/^#{1,6}\s/, "") : line;
    return `${numbered ? `${n}. ` : prefix}${base}`;
  });
  const insert = next.join("\n");
  return { from, to, insert, selectFrom: from, selectTo: from + insert.length };
}

/** `[text](url)` with "url" selected, ready to paste over. */
export function insertLink(
  value: string,
  start: number,
  end: number,
): MarkdownEdit {
  const text = value.slice(start, end).trim() || "link text";
  const insert = `[${text}](url)`;
  const urlAt = start + text.length + 3;
  return {
    from: start,
    to: end,
    insert,
    selectFrom: urlAt,
    selectTo: urlAt + 3,
  };
}

/** Inline `code` for one line; a fenced block for several. */
export function insertCode(
  value: string,
  start: number,
  end: number,
): MarkdownEdit {
  const selected = value.slice(start, end);
  if (!selected.includes("\n"))
    return wrapSelection(value, start, end, "`", "`", "code");
  const needsBreak = start > 0 && value[start - 1] !== "\n";
  const insert = `${needsBreak ? "\n" : ""}\`\`\`\n${selected.replace(/\n$/, "")}\n\`\`\`\n`;
  const at = start + (needsBreak ? 1 : 0) + 4;
  return {
    from: start,
    to: end,
    insert,
    selectFrom: at,
    selectTo: at + selected.replace(/\n$/, "").length,
  };
}

/**
 * Removes inline markdown from the selection: highlight, bold, italic,
 * strikethrough and code markers. List and heading markers are kept.
 */
export function clearInlineFormatting(
  value: string,
  start: number,
  end: number,
): MarkdownEdit {
  // Include markers hugging the selection (e.g. "**" just outside it).
  let from = start;
  let to = end;
  while (
    from > 0 &&
    /[*_~=`]/.test(value[from - 1]) &&
    value[from - 1] !== "\n"
  )
    from -= 1;
  while (to < value.length && /[*_~=`]/.test(value[to])) to += 1;
  const insert = value
    .slice(from, to)
    .replace(/==|\*\*|__|~~|`/g, "")
    .replace(/(^|\s)[*_](?=\S)/gm, "$1")
    .replace(/(\S)[*_](?=\s|$|[.,;:!?)])/gm, "$1");
  return { from, to, insert, selectFrom: from, selectTo: from + insert.length };
}
