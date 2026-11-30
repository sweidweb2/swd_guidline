"use client";

import type { ComponentType } from "react";
import { FontSize, TextStyle } from "@tiptap/extension-text-style";
import {
  EditorContent,
  useEditor,
  useEditorState,
  type Editor,
} from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import {
  BoldIcon,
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
import { Separator } from "@/components/ui/separator";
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
};

/** Basic rich-text editor: font size, bold, italic, underline, lists. */
export function RichTextEditor({
  id,
  value,
  onChange,
  onBlur,
  disabled = false,
  invalid = false,
  "aria-labelledby": ariaLabelledBy,
  "aria-describedby": ariaDescribedBy,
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
      <div className="rich-text px-3 py-3 text-foreground sm:px-4">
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
