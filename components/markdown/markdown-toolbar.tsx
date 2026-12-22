"use client";

import type { ComponentType, KeyboardEvent, RefObject } from "react";
import {
  BoldIcon,
  CodeIcon,
  HeadingIcon,
  HighlighterIcon,
  ItalicIcon,
  LinkIcon,
  ListChecksIcon,
  ListIcon,
  ListOrderedIcon,
  StrikethroughIcon,
  TextQuoteIcon,
} from "lucide-react";

import {
  insertCode,
  insertLink,
  prefixLines,
  wrapSelection,
  type MarkdownEdit,
} from "@/lib/markdown/edit";
import { toggleHighlight } from "@/lib/markdown/highlight";
import { cn } from "@/lib/utils";

export type MarkdownAction = {
  label: string;
  /** Shown in the tooltip. */
  keys?: string;
  icon: ComponentType<{ className?: string }>;
  edit: (value: string, start: number, end: number) => MarkdownEdit;
};

const ACTIONS: (MarkdownAction | "divider")[] = [
  {
    label: "Highlight",
    keys: "Ctrl+Shift+H",
    icon: HighlighterIcon,
    // Per line / cell, around formatting, merging overlaps (see the module).
    edit: toggleHighlight,
  },
  {
    label: "Bold",
    keys: "Ctrl+B",
    icon: BoldIcon,
    edit: (v, s, e) => wrapSelection(v, s, e, "**"),
  },
  {
    label: "Italic",
    keys: "Ctrl+I",
    icon: ItalicIcon,
    edit: (v, s, e) => wrapSelection(v, s, e, "*"),
  },
  {
    label: "Strikethrough",
    icon: StrikethroughIcon,
    edit: (v, s, e) => wrapSelection(v, s, e, "~~"),
  },
  "divider",
  {
    label: "Heading",
    icon: HeadingIcon,
    edit: (v, s, e) => prefixLines(v, s, e, "## "),
  },
  {
    label: "Bulleted list",
    icon: ListIcon,
    edit: (v, s, e) => prefixLines(v, s, e, "- "),
  },
  {
    label: "Numbered list",
    icon: ListOrderedIcon,
    edit: (v, s, e) => prefixLines(v, s, e, "1. ", true),
  },
  {
    label: "Task list",
    icon: ListChecksIcon,
    edit: (v, s, e) => prefixLines(v, s, e, "- [ ] "),
  },
  {
    label: "Quote",
    icon: TextQuoteIcon,
    edit: (v, s, e) => prefixLines(v, s, e, "> "),
  },
  "divider",
  {
    label: "Link",
    keys: "Ctrl+K",
    icon: LinkIcon,
    edit: insertLink,
  },
  {
    label: "Code",
    icon: CodeIcon,
    edit: insertCode,
  },
];

/** A toolbar action by its label (shared with the selection toolbar). */
export const markdownAction = (label: string) =>
  ACTIONS.find(
    (a): a is MarkdownAction => a !== "divider" && a.label === label,
  )!;

/**
 * Replaces `from`–`to` with `text` through the browser's own text insertion,
 * so undo/redo keep working and react-hook-form sees a normal input event.
 */
export function replaceText(
  textarea: HTMLTextAreaElement,
  from: number,
  to: number,
  text: string,
) {
  const before = textarea.value;
  textarea.focus();
  textarea.setSelectionRange(from, to);
  const inserted =
    typeof document.execCommand === "function" &&
    document.execCommand("insertText", false, text);
  if (!inserted || (textarea.value === before && from !== to)) {
    textarea.setRangeText(text, from, to, "end");
    textarea.dispatchEvent(new Event("input", { bubbles: true }));
  }
}

export function applyEdit(
  textarea: HTMLTextAreaElement,
  action: Pick<MarkdownAction, "edit">,
) {
  const { value, selectionStart, selectionEnd } = textarea;
  const edit = action.edit(value, selectionStart, selectionEnd);
  replaceText(textarea, edit.from, edit.to, edit.insert);
  textarea.setSelectionRange(edit.selectFrom, edit.selectTo);
}

/**
 * Keyboard shortcuts for a markdown textarea: Ctrl/⌘+B bold, +I italic,
 * +K link, +Shift+H highlight. Returns true when it handled the key.
 */
export function handleMarkdownShortcut(
  event: KeyboardEvent<HTMLTextAreaElement>,
): boolean {
  if (!(event.ctrlKey || event.metaKey) || event.altKey) return false;
  const key = event.key.toLowerCase();
  const label = event.shiftKey
    ? key === "h"
      ? "Highlight"
      : null
    : key === "b"
      ? "Bold"
      : key === "i"
        ? "Italic"
        : key === "k"
          ? "Link"
          : null;
  if (!label) return false;
  event.preventDefault();
  applyEdit(event.currentTarget, markdownAction(label));
  return true;
}

/**
 * Formatting bar for a markdown textarea: each button wraps or prefixes the
 * selection with the right syntax (and removes it when it's already there).
 * `==text==` is the highlight syntax the preview understands.
 */
export function MarkdownToolbar({
  textareaRef,
  disabled,
  className,
}: {
  textareaRef: RefObject<HTMLTextAreaElement | null>;
  disabled?: boolean;
  className?: string;
}) {
  return (
    <div
      role="toolbar"
      aria-label="Markdown formatting"
      // Keep the textarea's selection while clicking buttons.
      onMouseDown={(event) => event.preventDefault()}
      className={cn(
        "flex flex-wrap items-center gap-0.5 rounded-t-md border border-b-0 bg-muted/40 p-1",
        className,
      )}
    >
      {ACTIONS.map((action, i) =>
        action === "divider" ? (
          <span
            key={`divider-${i}`}
            aria-hidden
            className="mx-1 h-5 w-px bg-border"
          />
        ) : (
          <button
            key={action.label}
            type="button"
            title={
              action.keys ? `${action.label} (${action.keys})` : action.label
            }
            aria-label={action.label}
            disabled={disabled}
            onClick={() => {
              if (textareaRef.current) applyEdit(textareaRef.current, action);
            }}
            className="flex size-9 items-center justify-center rounded-md text-foreground/80 transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none disabled:pointer-events-none disabled:opacity-50 sm:size-8"
          >
            <action.icon className="size-4" />
          </button>
        ),
      )}
    </div>
  );
}
