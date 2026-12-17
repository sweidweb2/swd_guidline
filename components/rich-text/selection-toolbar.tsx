"use client";

import { useEffect, useRef, useState, type ComponentType } from "react";
import { useEditorState, type Editor } from "@tiptap/react";
import { BubbleMenu } from "@tiptap/react/menus";
import {
  BanIcon,
  BoldIcon,
  ClipboardPasteIcon,
  CopyIcon,
  HighlighterIcon,
  ItalicIcon,
  RemoveFormattingIcon,
  ScissorsIcon,
  UnderlineIcon,
} from "lucide-react";
import { toast } from "sonner";

import { HIGHLIGHT_COLORS, toHighlightHex } from "@/lib/rich-text/colors";
import { cn } from "@/lib/utils";

/** Paste needs the async Clipboard API (secure context, most browsers). */
function canReadClipboard(): boolean {
  return (
    typeof navigator !== "undefined" &&
    typeof navigator.clipboard?.readText === "function"
  );
}

const PLUGIN_KEY = "selectionToolbar";

/**
 * Where the toolbar is mounted: inside an open dialog (so clicks don't count
 * as "outside" and close it), otherwise on <body> so the editor's rounded,
 * overflow-hidden frame never clips it.
 */
function mountPoint(editor: Editor): HTMLElement {
  return (
    editor.view.dom.closest<HTMLElement>('[role="dialog"]') ?? document.body
  );
}

/**
 * Floating toolbar shown above a text selection (below it on touch screens,
 * where the system menu sits above). Positioned by floating-ui: it flips and
 * shifts to stay inside the viewport, and hides when the selection collapses
 * or the editor loses focus.
 */
export function SelectionToolbar({
  editor,
  allowHighlight,
}: {
  editor: Editor;
  allowHighlight: boolean;
}) {
  const [swatches, setSwatches] = useState(false);
  const menu = useRef<HTMLDivElement>(null);

  // Hide when focus really leaves the editor. (Tiptap skips the first blur
  // after a click on the menu; our buttons never take focus, so that skip
  // would otherwise swallow the next click outside.)
  useEffect(() => {
    function onBlur({ event }: { event: FocusEvent }) {
      const next = event.relatedTarget as Node | null;
      if (next && menu.current?.contains(next)) return;
      window.setTimeout(() => {
        if (editor.isDestroyed || editor.view.hasFocus()) return;
        editor.view.dispatch(editor.state.tr.setMeta(PLUGIN_KEY, "hide"));
      });
    }
    editor.on("blur", onBlur);
    return () => {
      editor.off("blur", onBlur);
    };
  }, [editor]);
  const state = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      bold: e.isActive("bold"),
      italic: e.isActive("italic"),
      underline: e.isActive("underline"),
      highlight: allowHighlight
        ? toHighlightHex(
            e.getAttributes("textStyle").backgroundColor as string | undefined,
          )
        : null,
    }),
  });
  const touch =
    typeof window !== "undefined" &&
    window.matchMedia?.("(pointer: coarse)").matches;
  const paste = canReadClipboard();

  /** Copy / cut through the editor so formatting goes with the text. */
  function clipboardCommand(kind: "copy" | "cut") {
    const ok = document.execCommand(kind);
    if (ok) {
      toast.success(kind === "copy" ? "Copied" : "Cut");
      return;
    }
    // Fallback: plain text via the Clipboard API.
    const { from, to } = editor.state.selection;
    const text = editor.state.doc.textBetween(from, to, "\n");
    void navigator.clipboard
      ?.writeText(text)
      .then(() => {
        if (kind === "cut") editor.chain().focus().deleteSelection().run();
        toast.success(kind === "copy" ? "Copied" : "Cut");
      })
      .catch(() => toast.error(`Press Ctrl+${kind === "copy" ? "C" : "X"}`));
  }

  /** Pastes over the selection, rich when the clipboard has HTML. */
  async function pasteFromClipboard() {
    try {
      if (typeof navigator.clipboard.read === "function") {
        const items = await navigator.clipboard.read();
        for (const item of items) {
          if (item.types.includes("text/html")) {
            const html = await (await item.getType("text/html")).text();
            // Same path as Ctrl+V: schema rules drop anything unsupported.
            editor.view.pasteHTML(html);
            editor.commands.focus();
            return;
          }
        }
      }
      const text = await navigator.clipboard.readText();
      if (text) editor.view.pasteText(text);
      editor.commands.focus();
    } catch {
      toast.error("Allow clipboard access, or press Ctrl+V");
    }
  }

  return (
    <BubbleMenu
      ref={menu}
      editor={editor}
      pluginKey={PLUGIN_KEY}
      appendTo={() => mountPoint(editor)}
      updateDelay={120}
      options={{
        strategy: "fixed",
        placement: touch ? "bottom" : "top",
        offset: 8,
        flip: { padding: 8 },
        shift: { padding: 8 },
        onHide: () => setSwatches(false),
      }}
      shouldShow={({ editor: e, state: s, from, to, view }) => {
        if (!e.isEditable || s.selection.empty) return false;
        if (!s.doc.textBetween(from, to, " ").trim()) return false;
        return view.hasFocus();
      }}
      className="z-[60]"
    >
      <div
        role="toolbar"
        aria-label="Selected text"
        // Keep the selection: toolbar clicks must not move focus.
        onMouseDown={(event) => event.preventDefault()}
        className="flex max-w-[calc(100vw-1rem)] flex-col gap-1 rounded-lg border bg-popover p-1 text-popover-foreground shadow-lg"
      >
        <div className="flex items-center gap-0.5 overflow-x-auto [scrollbar-width:none]">
          <Tool
            label="Bold"
            icon={BoldIcon}
            active={state.bold}
            onClick={() => editor.chain().focus().toggleBold().run()}
          />
          <Tool
            label="Italic"
            icon={ItalicIcon}
            active={state.italic}
            onClick={() => editor.chain().focus().toggleItalic().run()}
          />
          <Tool
            label="Underline"
            icon={UnderlineIcon}
            active={state.underline}
            onClick={() => editor.chain().focus().toggleUnderline().run()}
          />
          {allowHighlight ? (
            <Tool
              label="Highlight"
              icon={HighlighterIcon}
              active={Boolean(state.highlight) || swatches}
              expanded={swatches}
              swatch={state.highlight}
              onClick={() => setSwatches((v) => !v)}
            />
          ) : null}
          <Tool
            label="Clear formatting"
            icon={RemoveFormattingIcon}
            onClick={() => editor.chain().focus().unsetAllMarks().run()}
          />
          <span aria-hidden className="mx-0.5 h-5 w-px shrink-0 bg-border" />
          <Tool
            label="Copy"
            icon={CopyIcon}
            onClick={() => clipboardCommand("copy")}
          />
          <Tool
            label="Cut"
            icon={ScissorsIcon}
            onClick={() => clipboardCommand("cut")}
          />
          {paste ? (
            <Tool
              label="Paste"
              icon={ClipboardPasteIcon}
              onClick={() => void pasteFromClipboard()}
            />
          ) : null}
        </div>

        {allowHighlight && swatches ? (
          <div
            role="group"
            aria-label="Highlight colors"
            className="flex items-center gap-1 border-t px-0.5 pt-1"
          >
            <button
              type="button"
              title="No highlight"
              aria-label="No highlight"
              onClick={() => {
                editor.chain().focus().unsetBackgroundColor().run();
                setSwatches(false);
              }}
              className="flex size-8 items-center justify-center rounded-md text-muted-foreground hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
            >
              <BanIcon className="size-4" />
            </button>
            {HIGHLIGHT_COLORS.map((color) => (
              <button
                key={color.hex}
                type="button"
                title={`${color.name} highlight`}
                aria-label={`${color.name} highlight`}
                aria-pressed={state.highlight === color.hex}
                onClick={() => {
                  editor.chain().focus().setBackgroundColor(color.hex).run();
                  setSwatches(false);
                }}
                className={cn(
                  "size-7 shrink-0 rounded-md border border-black/10 transition-transform hover:scale-110 focus-visible:ring-3 focus-visible:ring-ring/60 focus-visible:outline-none",
                  state.highlight === color.hex &&
                    "ring-2 ring-foreground ring-offset-1 ring-offset-popover",
                )}
                style={{ background: color.hex }}
              />
            ))}
          </div>
        ) : null}
      </div>
    </BubbleMenu>
  );
}

function Tool({
  label,
  icon: Icon,
  active,
  expanded,
  swatch,
  onClick,
}: {
  label: string;
  icon: ComponentType<{ className?: string }>;
  active?: boolean;
  expanded?: boolean;
  swatch?: string | null;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      aria-pressed={
        active === undefined || expanded !== undefined ? undefined : active
      }
      aria-expanded={expanded}
      onClick={onClick}
      className={cn(
        "relative flex size-9 shrink-0 items-center justify-center rounded-md text-foreground/80 transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none sm:size-8",
        active && "bg-primary/15 text-foreground",
      )}
    >
      <Icon className="size-4" />
      {swatch ? (
        <span
          aria-hidden
          className="absolute inset-x-2 bottom-1 h-[3px] rounded-full"
          style={{ background: swatch }}
        />
      ) : null}
    </button>
  );
}
