"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentType,
  type RefObject,
} from "react";
import { createPortal } from "react-dom";
import {
  BoldIcon,
  ClipboardPasteIcon,
  CodeIcon,
  CopyIcon,
  HighlighterIcon,
  ItalicIcon,
  LinkIcon,
  RemoveFormattingIcon,
  ScissorsIcon,
  StrikethroughIcon,
} from "lucide-react";
import { toast } from "sonner";

import {
  applyEdit,
  markdownAction,
  replaceText,
} from "@/components/markdown/markdown-toolbar";
import { caretRect } from "@/lib/markdown/caret";
import { clearInlineFormatting } from "@/lib/markdown/edit";
import { cn } from "@/lib/utils";

const GAP = 8;
const EDGE = 8;

type Spot = { left: number; top: number };

/**
 * Floating toolbar over a text selection in a markdown <textarea> — the same
 * idea as the rich-text editor's selection toolbar: format (highlight, bold,
 * italic, strikethrough, link, code, clear), copy, cut and paste. It sits
 * above the selection (below on touch screens or when there's no room),
 * stays inside the viewport and hides when the selection is cleared or the
 * textarea loses focus.
 */
export function MarkdownSelectionToolbar({
  textareaRef,
}: {
  textareaRef: RefObject<HTMLTextAreaElement | null>;
}) {
  const bar = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [spot, setSpot] = useState<Spot | null>(null);
  const [mount, setMount] = useState<HTMLElement | null>(null);
  const [canPaste, setCanPaste] = useState(false);
  // Selection the user dismissed with Esc; stays hidden until it changes.
  const dismissed = useRef<string | null>(null);

  /** Recomputes visibility and position from the textarea's selection. */
  const update = useCallback(() => {
    const ta = textareaRef.current;
    if (
      !ta ||
      ta.disabled ||
      document.activeElement !== ta ||
      ta.selectionStart === ta.selectionEnd ||
      !ta.value.slice(ta.selectionStart, ta.selectionEnd).trim()
    ) {
      dismissed.current = null;
      setOpen(false);
      return;
    }
    const key = `${ta.selectionStart}:${ta.selectionEnd}:${ta.value.length}`;
    if (dismissed.current === key) return;
    dismissed.current = null;
    setMount(ta.closest<HTMLElement>('[role="dialog"]') ?? document.body);
    setOpen(true);
  }, [textareaRef]);

  // Listen to everything that can change the selection or its position.
  useEffect(() => {
    const ta = textareaRef.current;
    if (!ta) return;
    setCanPaste(typeof navigator.clipboard?.readText === "function");
    let frame = 0;
    const schedule = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(update);
    };
    const hide = () => setOpen(false);
    // Esc hides the bar first (a second Esc can close a dialog). Caught on
    // window in the capture phase, before a dialog's own Esc handler.
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" && open && document.activeElement === ta) {
        event.stopPropagation();
        event.preventDefault();
        dismissed.current = `${ta.selectionStart}:${ta.selectionEnd}:${ta.value.length}`;
        hide();
      }
    };
    const events = ["select", "mouseup", "keyup", "input", "scroll", "focus"];
    events.forEach((e) => ta.addEventListener(e, schedule));
    ta.addEventListener("blur", hide);
    window.addEventListener("keydown", onKey, true);
    document.addEventListener("selectionchange", schedule);
    window.addEventListener("resize", schedule);
    window.addEventListener("scroll", schedule, true);
    return () => {
      cancelAnimationFrame(frame);
      events.forEach((e) => ta.removeEventListener(e, schedule));
      ta.removeEventListener("blur", hide);
      window.removeEventListener("keydown", onKey, true);
      document.removeEventListener("selectionchange", schedule);
      window.removeEventListener("resize", schedule);
      window.removeEventListener("scroll", schedule, true);
    };
  }, [textareaRef, update, open]);

  // Place the bar once it's rendered (its size is needed).
  useLayoutEffect(() => {
    const ta = textareaRef.current;
    const el = bar.current;
    if (!open || !ta || !el || !mount) return;

    const start = caretRect(ta, ta.selectionStart);
    const end = caretRect(ta, ta.selectionEnd);
    const box = ta.getBoundingClientRect();
    // Selection scrolled out of the textarea's view: nothing to point at.
    if (end.top + end.height < box.top || start.top > box.bottom) {
      setSpot(null);
      return;
    }

    const w = el.offsetWidth;
    const h = el.offsetHeight;
    // Stay inside the visible area: the screen, and the dialog when inside
    // one (a dialog clips anything past its edges).
    const inDialog = mount !== document.body;
    const m = mount.getBoundingClientRect();
    const bounds = {
      left: Math.max(inDialog ? m.left : 0, 0) + EDGE,
      right:
        Math.min(inDialog ? m.right : window.innerWidth, window.innerWidth) -
        EDGE,
      top: Math.max(inDialog ? m.top : 0, 0) + EDGE,
      bottom:
        Math.min(inDialog ? m.bottom : window.innerHeight, window.innerHeight) -
        EDGE,
    };

    const touch = window.matchMedia?.("(pointer: coarse)").matches;
    const selTop = Math.max(start.top, box.top);
    const selBottom = Math.min(end.top + end.height, box.bottom);
    const sameLine = start.top === end.top;
    const centre = sameLine ? (start.left + end.left) / 2 : start.left + w / 2;

    const above = selTop - h - GAP;
    const below = selBottom + GAP;
    let top = touch ? below : above;
    if (!touch && top < bounds.top) top = below; // flip below
    if (touch && top + h > bounds.bottom) top = above;
    const left = Math.min(
      Math.max(centre - w / 2, bounds.left),
      Math.max(bounds.right - w, bounds.left),
    );

    // In a dialog the bar is positioned inside it (the dialog scrolls).
    setSpot(
      inDialog
        ? {
            left: left - m.left - mount.clientLeft + mount.scrollLeft,
            top: top - m.top - mount.clientTop + mount.scrollTop,
          }
        : { left, top },
    );
  }, [open, mount, textareaRef]);

  if (!open || !mount) return null;

  const ta = () => textareaRef.current;
  const run = (label: string) => {
    const el = ta();
    if (el) applyEdit(el, markdownAction(label));
  };

  async function copy(cut: boolean) {
    const el = ta();
    if (!el) return;
    const ok = document.execCommand(cut ? "cut" : "copy");
    if (!ok) {
      const text = el.value.slice(el.selectionStart, el.selectionEnd);
      try {
        await navigator.clipboard.writeText(text);
        if (cut) replaceText(el, el.selectionStart, el.selectionEnd, "");
      } catch {
        toast.error(`Press Ctrl+${cut ? "X" : "C"}`);
        return;
      }
    }
    toast.success(cut ? "Cut" : "Copied");
  }

  async function paste() {
    const el = ta();
    if (!el) return;
    try {
      const text = await navigator.clipboard.readText();
      if (text) replaceText(el, el.selectionStart, el.selectionEnd, text);
    } catch {
      toast.error("Allow clipboard access, or press Ctrl+V");
    }
  }

  return createPortal(
    <div
      ref={bar}
      role="toolbar"
      aria-label="Selected text"
      onMouseDown={(event) => event.preventDefault()}
      style={{
        position: mount === document.body ? "fixed" : "absolute",
        // Never wider than the dialog (or screen); scrolls sideways if needed.
        maxWidth:
          mount === document.body ? "calc(100vw - 16px)" : "calc(100% - 16px)",
        left: spot?.left ?? 0,
        top: spot?.top ?? 0,
        visibility: spot ? "visible" : "hidden",
      }}
      className="z-[60] flex items-center gap-0.5 overflow-x-auto rounded-lg border bg-popover p-1 text-popover-foreground shadow-lg [scrollbar-width:none]"
    >
      <Tool
        label="Highlight"
        icon={HighlighterIcon}
        onClick={() => run("Highlight")}
      />
      <Tool label="Bold" icon={BoldIcon} onClick={() => run("Bold")} />
      <Tool label="Italic" icon={ItalicIcon} onClick={() => run("Italic")} />
      <Tool
        label="Strikethrough"
        icon={StrikethroughIcon}
        onClick={() => run("Strikethrough")}
      />
      <Tool label="Link" icon={LinkIcon} onClick={() => run("Link")} />
      <Tool label="Code" icon={CodeIcon} onClick={() => run("Code")} />
      <Tool
        label="Clear formatting"
        icon={RemoveFormattingIcon}
        onClick={() => {
          const el = ta();
          if (el) applyEdit(el, { edit: clearInlineFormatting });
        }}
      />
      <span aria-hidden className="mx-0.5 h-5 w-px shrink-0 bg-border" />
      <Tool label="Copy" icon={CopyIcon} onClick={() => void copy(false)} />
      <Tool label="Cut" icon={ScissorsIcon} onClick={() => void copy(true)} />
      {canPaste ? (
        <Tool
          label="Paste"
          icon={ClipboardPasteIcon}
          onClick={() => void paste()}
        />
      ) : null}
    </div>,
    mount,
  );
}

function Tool({
  label,
  icon: Icon,
  onClick,
}: {
  label: string;
  icon: ComponentType<{ className?: string }>;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      onClick={onClick}
      className={cn(
        "flex size-9 shrink-0 items-center justify-center rounded-md text-foreground/80 transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none sm:size-8",
      )}
    >
      <Icon className="size-4" />
    </button>
  );
}
