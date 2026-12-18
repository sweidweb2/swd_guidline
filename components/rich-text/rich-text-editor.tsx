"use client";

import { lazy, memo, Suspense } from "react";

import type { RichTextEditorProps } from "@/components/rich-text/rich-text-editor-core";
import { cn } from "@/lib/utils";

export type { RichTextEditorProps };

// Tiptap + ProseMirror are ~140 KB gzipped. Loading them on demand keeps
// them out of every page that merely imports a form (visitor pages, Preview
// mode, closed dialogs); the code downloads the first time an editor renders.
const RichTextEditorCore = lazy(
  () => import("@/components/rich-text/rich-text-editor-core"),
);

/** Starts the editor download early, e.g. on hover of an "Edit" button. */
export function preloadRichTextEditor() {
  void import("@/components/rich-text/rich-text-editor-core");
}

/**
 * Basic rich-text editor: font size, bold, italic, underline, text color,
 * highlight, lists — plus a floating toolbar on any text selection (format,
 * copy, cut, paste). Every editor in the app uses this one component.
 * The editor code loads lazily; until then a same-sized placeholder shows.
 *
 * `value` is the starting content only (the editor owns the text after
 * that), so a new `value` alone doesn't re-render it: typing doesn't
 * re-render the whole editor through the form. To load different content,
 * remount it with a new `key`.
 */
export const RichTextEditor = memo(function RichTextEditor(
  props: RichTextEditorProps,
) {
  return (
    <Suspense fallback={<RichTextEditorPlaceholder {...props} />}>
      <RichTextEditorCore {...props} />
    </Suspense>
  );
}, sameExceptValue);

function sameExceptValue(
  prev: RichTextEditorProps,
  next: RichTextEditorProps,
): boolean {
  const keys = new Set([...Object.keys(prev), ...Object.keys(next)]);
  for (const key of keys) {
    if (key === "value") continue;
    const k = key as keyof RichTextEditorProps;
    if (!Object.is(prev[k], next[k])) return false;
  }
  return true;
}

/** Same frame and height as the editor, so nothing shifts when it loads. */
function RichTextEditorPlaceholder({
  invalid = false,
  disabled = false,
  contentClassName,
}: RichTextEditorProps) {
  return (
    <div
      aria-busy="true"
      className={cn(
        "overflow-hidden rounded-lg border bg-transparent dark:bg-input/30",
        invalid ? "border-destructive" : "border-input",
        disabled && "opacity-60",
      )}
    >
      <div className="flex h-[6.5rem] items-center border-b border-input bg-muted/40 p-1.5 sm:h-11">
        <span className="sr-only">Loading editor…</span>
      </div>
      <div
        className={cn(
          "rich-text px-3 py-3 text-foreground sm:px-4",
          contentClassName,
        )}
      >
        <div className="ProseMirror animate-pulse rounded-md bg-muted/30" />
      </div>
    </div>
  );
}
