"use client";

import { useMemo, useRef, useState, type ComponentType } from "react";
import {
  Table,
  TableCell,
  TableHeader,
  TableRow,
} from "@tiptap/extension-table";
import {
  BackgroundColor,
  Color,
  FontSize,
  TextStyle,
} from "@tiptap/extension-text-style";
import {
  EditorContent,
  useEditor,
  useEditorState,
  type Editor,
} from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import {
  BanIcon,
  BoldIcon,
  CheckIcon,
  HighlighterIcon,
  ItalicIcon,
  LinkIcon,
  ListIcon,
  ListOrderedIcon,
  Redo2Icon,
  TableIcon,
  UnderlineIcon,
  Undo2Icon,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { SelectionToolbar } from "@/components/rich-text/selection-toolbar";
import { Separator } from "@/components/ui/separator";
import {
  HIGHLIGHT_COLORS,
  TEXT_COLOR_ROWS,
  toHighlightHex,
  toPaletteHex,
} from "@/lib/rich-text/colors";
import { RICH_TEXT_FONT_SIZES } from "@/lib/rich-text/font-sizes";
import { MAX_TABLE_COLUMNS } from "@/lib/rich-text/tables";
import { cn } from "@/lib/utils";

const NORMAL_SIZE = "normal";

export type RichTextEditorProps = {
  id?: string;
  value: string;
  onChange: (html: string) => void;
  onBlur?: () => void;
  disabled?: boolean;
  invalid?: boolean;
  "aria-labelledby"?: string;
  "aria-describedby"?: string;
  /** Extra classes for the writing area, e.g. a taller min height. */
  contentClassName?: string;
  /** Adds a table tool (max MAX_TABLE_COLUMNS columns). */
  allowTables?: boolean;
  /** Highlighter (text background, HIGHLIGHT_COLORS); on by default. */
  allowHighlight?: boolean;
  /**
   * Links: typed or pasted URLs become links, plus a Link button. Save with
   * sanitizeRichText(html, { links: true }) so they're kept.
   */
  allowLinks?: boolean;
};

/**
 * Basic rich-text editor: font size, bold, italic, underline, text color,
 * highlight, lists — plus a floating toolbar on any text selection (format,
 * copy, cut, paste). Every editor in the app uses this one component.
 */
export default function RichTextEditorCore({
  id,
  value,
  onChange,
  onBlur,
  disabled = false,
  invalid = false,
  "aria-labelledby": ariaLabelledBy,
  "aria-describedby": ariaDescribedBy,
  contentClassName,
  allowTables = false,
  allowHighlight = true,
  allowLinks = false,
}: RichTextEditorProps) {
  const tableExtensions = useMemo(
    () =>
      allowTables
        ? [
            Table.configure({ resizable: false }),
            TableRow,
            TableHeader,
            TableCell,
          ]
        : [],
    [allowTables],
  );
  // The latest text, so an editor that Tiptap re-creates (e.g. after a
  // hidden <Activity> unmounted its effects) starts from the draft, not from
  // the first `value` (this component doesn't re-render on every keystroke).
  const latest = useRef<string | null>(null);
  const editor = useEditor({
    immediatelyRender: false,
    // Read when Tiptap creates the editor (it spreads these options then).
    get content() {
      return latest.current ?? value;
    },
    editable: !disabled,
    extensions: [
      StarterKit.configure({
        heading: false,
        blockquote: false,
        code: false,
        codeBlock: false,
        horizontalRule: false,
        link: allowLinks
          ? {
              openOnClick: false,
              autolink: true,
              linkOnPaste: true,
              defaultProtocol: "https",
              // Same rule as the sanitizer: web and mail links only.
              isAllowedUri: (url) => isSafeLink(url),
            }
          : false,
        strike: false,
      }),
      TextStyle,
      FontSize,
      Color,
      ...(allowHighlight ? [BackgroundColor] : []),
      ...tableExtensions,
    ],
    editorProps: {
      attributes: {
        ...(id ? { id } : {}),
        role: "textbox",
        "aria-multiline": "true",
        ...(ariaLabelledBy ? { "aria-labelledby": ariaLabelledBy } : {}),
        ...(ariaDescribedBy ? { "aria-describedby": ariaDescribedBy } : {}),
        ...(invalid ? { "aria-invalid": "true" } : {}),
      },
    },
    onUpdate: ({ editor: e }) => {
      const html = e.isEmpty ? "" : e.getHTML();
      latest.current = html;
      onChange(html);
    },
    onBlur: () => onBlur?.(),
  });

  return (
    <div
      className={cn(
        "overflow-hidden rounded-lg border bg-transparent transition-[box-shadow,border-color] dark:bg-input/30",
        "focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50",
        invalid
          ? "border-destructive ring-3 ring-destructive/20"
          : "border-input",
        disabled && "opacity-60",
      )}
    >
      <Toolbar
        editor={editor}
        disabled={disabled}
        allowTables={allowTables}
        allowHighlight={allowHighlight}
        allowLinks={allowLinks}
      />
      <div
        className={cn(
          "rich-text px-3 py-3 text-foreground sm:px-4",
          contentClassName,
        )}
      >
        <EditorContent editor={editor} />
        {editor && !disabled ? (
          <SelectionToolbar editor={editor} allowHighlight={allowHighlight} />
        ) : null}
      </div>
    </div>
  );
}

function Toolbar({
  editor,
  disabled,
  allowTables,
  allowHighlight,
  allowLinks,
}: {
  editor: Editor | null;
  disabled: boolean;
  allowTables: boolean;
  allowHighlight: boolean;
  allowLinks: boolean;
}) {
  const state = useEditorState({
    editor,
    selector: ({ editor: e }) => {
      if (!e) return null;
      return {
        bold: e.isActive("bold"),
        italic: e.isActive("italic"),
        underline: e.isActive("underline"),
        bulletList: e.isActive("bulletList"),
        orderedList: e.isActive("orderedList"),
        link: allowLinks && e.isActive("link"),
        fontSize:
          (e.getAttributes("textStyle").fontSize as string | undefined) ?? null,
        color: toPaletteHex(
          e.getAttributes("textStyle").color as string | undefined,
        ),
        highlight: allowHighlight
          ? toHighlightHex(
              e.getAttributes("textStyle").backgroundColor as
                string | undefined,
            )
          : null,
        canUndo: e.can().undo(),
        canRedo: e.can().redo(),
        inTable: allowTables && e.isActive("table"),
        tableColumns: allowTables ? currentTableColumns(e) : 0,
      };
    },
  });

  const off = disabled || !editor || !state;
  const sizeValue =
    RICH_TEXT_FONT_SIZES.find((s) => s.value === state?.fontSize)?.value ??
    NORMAL_SIZE;

  return (
    <div
      role="toolbar"
      aria-label="Text formatting"
      className="flex flex-wrap items-center gap-1 border-b border-input bg-muted/40 p-1.5"
    >
      <Select
        value={sizeValue}
        disabled={off}
        onValueChange={(next) => {
          if (!editor) return;
          const chain = editor.chain().focus();
          if (next === NORMAL_SIZE) chain.unsetFontSize().run();
          else chain.setFontSize(next).run();
        }}
      >
        <SelectTrigger
          aria-label="Font size"
          className="h-11 w-[7.5rem] bg-background sm:h-8"
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {RICH_TEXT_FONT_SIZES.map((size) => (
            <SelectItem key={size.label} value={size.value ?? NORMAL_SIZE}>
              {size.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Separator orientation="vertical" className="mx-1 hidden h-6 sm:block" />

      <ToolButton
        label="Bold"
        icon={BoldIcon}
        active={state?.bold}
        disabled={off}
        onClick={() => editor?.chain().focus().toggleBold().run()}
      />
      <ToolButton
        label="Italic"
        icon={ItalicIcon}
        active={state?.italic}
        disabled={off}
        onClick={() => editor?.chain().focus().toggleItalic().run()}
      />
      <ToolButton
        label="Underline"
        icon={UnderlineIcon}
        active={state?.underline}
        disabled={off}
        onClick={() => editor?.chain().focus().toggleUnderline().run()}
      />
      <TextColorPicker
        value={state?.color ?? null}
        disabled={off}
        onChange={(hex) => {
          if (!editor) return;
          const chain = editor.chain().focus();
          if (hex) chain.setColor(hex).run();
          else chain.unsetColor().run();
        }}
      />
      {allowHighlight ? (
        <HighlightPicker
          value={state?.highlight ?? null}
          disabled={off}
          onChange={(hex) => {
            if (!editor) return;
            const chain = editor.chain().focus();
            if (hex) chain.setBackgroundColor(hex).run();
            else chain.unsetBackgroundColor().run();
          }}
        />
      ) : null}

      <Separator orientation="vertical" className="mx-1 hidden h-6 sm:block" />

      <ToolButton
        label="Bullet list"
        icon={ListIcon}
        active={state?.bulletList}
        disabled={off}
        onClick={() => editor?.chain().focus().toggleBulletList().run()}
      />
      <ToolButton
        label="Numbered list"
        icon={ListOrderedIcon}
        active={state?.orderedList}
        disabled={off}
        onClick={() => editor?.chain().focus().toggleOrderedList().run()}
      />
      {allowLinks ? (
        <ToolButton
          label={state?.link ? "Remove link" : "Link"}
          icon={LinkIcon}
          active={state?.link}
          disabled={off}
          onClick={() => editor && toggleLink(editor)}
        />
      ) : null}

      {allowTables ? (
        <TableMenu
          editor={editor}
          disabled={off}
          inTable={Boolean(state?.inTable)}
          columns={state?.tableColumns ?? 0}
        />
      ) : null}

      <Separator orientation="vertical" className="mx-1 hidden h-6 sm:block" />

      <ToolButton
        label="Undo"
        icon={Undo2Icon}
        disabled={off || !state?.canUndo}
        onClick={() => editor?.chain().focus().undo().run()}
      />
      <ToolButton
        label="Redo"
        icon={Redo2Icon}
        disabled={off || !state?.canRedo}
        onClick={() => editor?.chain().focus().redo().run()}
      />
    </div>
  );
}

/** http(s) or mailto, the only links the sanitizer keeps. */
function isSafeLink(url: string): boolean {
  return /^(https?:\/\/|mailto:)/i.test(url.trim());
}

/**
 * Link button: removes the link under the cursor, or asks for a URL and
 * links the selected text (or inserts the URL itself when nothing is
 * selected). "example.com" becomes "https://example.com".
 */
function toggleLink(editor: Editor) {
  if (editor.isActive("link")) {
    editor.chain().focus().extendMarkRange("link").unsetLink().run();
    return;
  }
  const typed = window.prompt("Link URL", "https://")?.trim();
  if (!typed || typed === "https://") return;
  const href = /^[a-z][a-z0-9+.-]*:/i.test(typed) ? typed : `https://${typed}`;
  if (!isSafeLink(href)) {
    window.alert("Use a web (https://) or email (mailto:) link.");
    return;
  }
  const chain = editor.chain().focus();
  if (editor.state.selection.empty) {
    chain
      .insertContent({
        type: "text",
        text: typed,
        marks: [{ type: "link", attrs: { href } }],
      })
      .run();
  } else {
    chain.extendMarkRange("link").setLink({ href }).run();
  }
}

function ToolButton({
  label,
  icon: Icon,
  active,
  disabled,
  onClick,
}: {
  label: string;
  icon: ComponentType<{ className?: string }>;
  active?: boolean;
  disabled?: boolean;
  onClick: () => void;
}) {
  const toggle = active !== undefined;
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      title={label}
      aria-label={label}
      aria-pressed={toggle ? active : undefined}
      disabled={disabled}
      onMouseDown={(event) => event.preventDefault()}
      onClick={onClick}
      className={cn(
        "size-11 sm:size-8",
        active && "bg-primary/15 text-foreground",
      )}
    >
      <Icon />
    </Button>
  );
}

/** Highlighter: a few soft background colors for marking key text. */
function HighlightPicker({
  value,
  disabled,
  onChange,
}: {
  value: string | null;
  disabled?: boolean;
  onChange: (hex: string | null) => void;
}) {
  const [open, setOpen] = useState(false);
  const pick = (hex: string | null) => {
    onChange(hex);
    setOpen(false);
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          title="Highlight"
          aria-label="Highlight"
          disabled={disabled}
          onMouseDown={(event) => event.preventDefault()}
          className={cn(
            "size-11 flex-col gap-0 sm:size-8",
            value && "bg-primary/15 text-foreground",
          )}
        >
          <HighlighterIcon className="size-4" />
          <span
            aria-hidden
            className="mt-0.5 h-[3px] w-4 rounded-full border border-border/60"
            style={{ background: value ?? "transparent" }}
          />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        className="w-auto p-3"
        onOpenAutoFocus={(event) => event.preventDefault()}
        onCloseAutoFocus={(event) => event.preventDefault()}
      >
        <button
          type="button"
          onClick={() => pick(null)}
          className="mb-2 flex min-h-10 w-full items-center gap-3 rounded-md px-2 text-sm hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
        >
          <BanIcon className="size-4 text-muted-foreground" />
          No highlight
        </button>
        <div role="group" aria-label="Highlight colors" className="flex gap-2">
          {HIGHLIGHT_COLORS.map((color) => {
            const selected = value === color.hex;
            return (
              <button
                key={color.hex}
                type="button"
                title={`${color.name} highlight`}
                aria-label={`${color.name} highlight`}
                aria-pressed={selected}
                onClick={() => pick(color.hex)}
                className={cn(
                  "flex size-9 items-center justify-center rounded-md border border-black/10 text-sm font-semibold text-[#18181b] transition-transform hover:scale-105 focus-visible:ring-3 focus-visible:ring-ring/60 focus-visible:outline-none sm:size-8",
                  selected &&
                    "ring-2 ring-foreground ring-offset-2 ring-offset-popover",
                )}
                style={{ background: color.hex }}
              >
                {selected ? <CheckIcon className="size-3.5" /> : "A"}
              </button>
            );
          })}
        </div>
      </PopoverContent>
    </Popover>
  );
}

/** Google Docs–style text color palette. */
function TextColorPicker({
  value,
  disabled,
  onChange,
}: {
  value: string | null;
  disabled?: boolean;
  onChange: (hex: string | null) => void;
}) {
  const [open, setOpen] = useState(false);
  const pick = (hex: string | null) => {
    onChange(hex);
    setOpen(false);
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          title="Text color"
          aria-label="Text color"
          disabled={disabled}
          onMouseDown={(event) => event.preventDefault()}
          className="size-11 flex-col gap-0 sm:size-8"
        >
          <span className="text-[0.95rem] leading-none font-semibold">A</span>
          <span
            aria-hidden
            className="mt-0.5 h-[3px] w-4 rounded-full border border-border/60"
            style={{ background: value ?? "currentColor" }}
          />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        className="w-auto p-3"
        onOpenAutoFocus={(event) => event.preventDefault()}
        onCloseAutoFocus={(event) => event.preventDefault()}
      >
        <button
          type="button"
          onClick={() => pick(null)}
          className="mb-2 flex min-h-10 w-full items-center gap-3 rounded-md px-2 text-sm hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
        >
          <BanIcon className="size-4 text-muted-foreground" />
          None
        </button>
        <div
          role="group"
          aria-label="Text colors"
          className="grid grid-cols-10 gap-1.5"
        >
          {TEXT_COLOR_ROWS.flat().map((color) => {
            const selected = value === color.hex;
            return (
              <button
                key={color.hex}
                type="button"
                title={color.name}
                aria-label={color.name}
                aria-pressed={selected}
                onClick={() => pick(color.hex)}
                className={cn(
                  "flex size-7 items-center justify-center rounded-full border border-black/10 transition-transform hover:scale-110 focus-visible:ring-3 focus-visible:ring-ring/60 focus-visible:outline-none sm:size-6 dark:border-white/15",
                  selected &&
                    "ring-2 ring-foreground ring-offset-2 ring-offset-popover",
                )}
                style={{ background: color.hex }}
              >
                {selected ? (
                  <CheckIcon
                    className={cn(
                      "size-3.5",
                      isLight(color.hex) ? "text-black" : "text-white",
                    )}
                  />
                ) : null}
              </button>
            );
          })}
        </div>
      </PopoverContent>
    </Popover>
  );
}

function isLight(hex: string) {
  const n = parseInt(hex.slice(1), 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  return 0.299 * r + 0.587 * g + 0.114 * b > 160;
}

/** Columns in the table around the cursor (0 when not in a table). */
function currentTableColumns(editor: Editor): number {
  const { $from } = editor.state.selection;
  for (let depth = $from.depth; depth > 0; depth--) {
    const node = $from.node(depth);
    if (node.type.name !== "table") continue;
    let widest = 0;
    node.forEach((row) => {
      let columns = 0;
      row.forEach((cell) => {
        columns += Number(cell.attrs.colspan) || 1;
      });
      widest = Math.max(widest, columns);
    });
    return widest;
  }
  return 0;
}

/** Insert a table, or edit the one under the cursor (max 4 columns). */
function TableMenu({
  editor,
  disabled,
  inTable,
  columns,
}: {
  editor: Editor | null;
  disabled: boolean;
  inTable: boolean;
  columns: number;
}) {
  const run = (fn: (chain: ReturnType<Editor["chain"]>) => void) => {
    if (!editor) return;
    const chain = editor.chain().focus();
    fn(chain);
  };
  const full = columns >= MAX_TABLE_COLUMNS;

  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          title="Table"
          aria-label="Table"
          disabled={disabled}
          onMouseDown={(event) => event.preventDefault()}
          className={cn(
            "size-11 sm:size-8",
            inTable && "bg-primary/15 text-foreground",
          )}
        >
          <TableIcon />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="start"
        className="w-56"
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          editor?.commands.focus();
        }}
      >
        {inTable ? (
          <>
            <DropdownMenuLabel className="text-xs text-muted-foreground">
              Table · {columns} / {MAX_TABLE_COLUMNS} columns
            </DropdownMenuLabel>
            <DropdownMenuItem
              disabled={full}
              onSelect={() => run((c) => c.addColumnAfter().run())}
            >
              Add column right
            </DropdownMenuItem>
            <DropdownMenuItem
              disabled={full}
              onSelect={() => run((c) => c.addColumnBefore().run())}
            >
              Add column left
            </DropdownMenuItem>
            <DropdownMenuItem
              onSelect={() => run((c) => c.addRowAfter().run())}
            >
              Add row below
            </DropdownMenuItem>
            <DropdownMenuItem
              onSelect={() => run((c) => c.addRowBefore().run())}
            >
              Add row above
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onSelect={() => run((c) => c.toggleHeaderRow().run())}
            >
              Toggle header row
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              disabled={columns <= 1}
              onSelect={() => run((c) => c.deleteColumn().run())}
            >
              Delete column
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => run((c) => c.deleteRow().run())}>
              Delete row
            </DropdownMenuItem>
            <DropdownMenuItem
              variant="destructive"
              onSelect={() => run((c) => c.deleteTable().run())}
            >
              Delete table
            </DropdownMenuItem>
          </>
        ) : (
          <>
            <DropdownMenuLabel className="text-xs text-muted-foreground">
              Insert table (max {MAX_TABLE_COLUMNS} columns)
            </DropdownMenuLabel>
            {[2, 3, 4].map((cols) => (
              <DropdownMenuItem
                key={cols}
                onSelect={() =>
                  run((c) =>
                    c.insertTable({ rows: 3, cols, withHeaderRow: true }).run(),
                  )
                }
              >
                {cols} columns × 3 rows
              </DropdownMenuItem>
            ))}
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
