"use client";

import { useState, type ComponentType } from "react";
import { Color, FontSize, TextStyle } from "@tiptap/extension-text-style";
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
  ItalicIcon,
  ListIcon,
  ListOrderedIcon,
  Redo2Icon,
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
import { Separator } from "@/components/ui/separator";
import { TEXT_COLOR_ROWS, toPaletteHex } from "@/lib/rich-text/colors";
import { RICH_TEXT_FONT_SIZES } from "@/lib/rich-text/font-sizes";
import { cn } from "@/lib/utils";

const NORMAL_SIZE = "normal";

type RichTextEditorProps = {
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
};

/** Basic rich-text editor: font size, bold, italic, underline, text color, lists. */
export function RichTextEditor({
  id,
  value,
  onChange,
  onBlur,
  disabled = false,
  invalid = false,
  "aria-labelledby": ariaLabelledBy,
  "aria-describedby": ariaDescribedBy,
  contentClassName,
}: RichTextEditorProps) {
  const editor = useEditor({
    immediatelyRender: false,
    editable: !disabled,
    extensions: [
      StarterKit.configure({
        heading: false,
        blockquote: false,
        code: false,
        codeBlock: false,
        horizontalRule: false,
        link: false,
        strike: false,
      }),
      TextStyle,
      FontSize,
      Color,
    ],
    content: value,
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
    onUpdate: ({ editor: e }) => onChange(e.isEmpty ? "" : e.getHTML()),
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
      <Toolbar editor={editor} disabled={disabled} />
      <div
        className={cn(
          "rich-text px-3 py-3 text-foreground sm:px-4",
          contentClassName,
        )}
      >
        <EditorContent editor={editor} />
      </div>
    </div>
  );
}

function Toolbar({
  editor,
  disabled,
}: {
  editor: Editor | null;
  disabled: boolean;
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
        fontSize:
          (e.getAttributes("textStyle").fontSize as string | undefined) ?? null,
        color: toPaletteHex(
          e.getAttributes("textStyle").color as string | undefined,
        ),
        canUndo: e.can().undo(),
        canRedo: e.can().redo(),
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
