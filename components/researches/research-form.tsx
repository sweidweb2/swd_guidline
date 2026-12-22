"use client";

import {
  useDeferredValue,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ComponentProps,
} from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { EyeIcon, PencilLineIcon } from "lucide-react";
import Link from "next/link";
import { useRouter } from "nextjs-toploader/app";
import {
  Controller,
  useForm,
  useWatch,
  type Control,
  type UseFormRegisterReturn,
} from "react-hook-form";

import {
  createResearch,
  createResearchImageUpload,
  discardResearchImage,
  updateResearch,
} from "@/actions/researches";
import { CoverImageField } from "@/components/forms/cover-image-field";
import { FieldError } from "@/components/forms/field-error";
import { MarkdownSelectionToolbar } from "@/components/markdown/markdown-selection-toolbar";
import {
  handleMarkdownShortcut,
  MarkdownToolbar,
} from "@/components/markdown/markdown-toolbar";
import { LazyMarkdownPreview } from "@/components/prompts/lazy-markdown-preview";
import { RichTextEditor } from "@/components/rich-text/rich-text-editor";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import {
  RESEARCH_IMAGE_LIMITS,
  RESEARCH_IMAGES_BUCKET,
  RESEARCH_LIMITS,
} from "@/constants/researches";
import { publicPath, researchPath } from "@/constants/routes";
import { useActionToast } from "@/hooks/use-action-toast";
import { autoTitle, markdownToPlain } from "@/lib/researches/text";
import { coverStateOf, saveWithCover } from "@/lib/storage/cover-upload";
import { cn } from "@/lib/utils";
import type { Research } from "@/types/research";
import type { CoverState } from "@/types/cover";
import {
  researchFormSchema,
  type ResearchFormInput,
  type ResearchFormValues,
} from "@/validations/research";

function defaultsOf(research?: Research): ResearchFormInput {
  return {
    title: research?.title ?? "",
    category: research?.category ?? "",
    body: research?.body ?? "",
    markdown: research?.markdown ?? "",
    isLtr: research?.isLtr ?? true,
    speaker: research?.speaker ?? "",
    references: research?.references ?? "",
  };
}

/** Rough plain text of editor HTML (only for the auto-title hint). */
function htmlToText(html: string): string {
  return html
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

/*
 * The pieces below each watch only the fields they show, so a keystroke in
 * the editor or the markdown box re-renders a small part of the form, not
 * the whole page (editor, cover, toolbars…).
 */

/** Suggested title from the first words of the text (deferred while typing). */
function useSuggestedTitle(control: Control<ResearchFormInput>) {
  const [body, markdown] = useWatch({ control, name: ["body", "markdown"] });
  const text = useDeferredValue(`${body ?? ""}\u0000${markdown ?? ""}`);
  return useMemo(() => {
    const [html, md] = text.split("\u0000");
    return autoTitle(htmlToText(html) || markdownToPlain(md));
  }, [text]);
}

/**
 * Title box whose placeholder shows the suggested title. It wraps and grows
 * with the text up to a few lines (4 on desktop), then scrolls. Enter doesn't
 * add a line: a title is one line of text, only wrapped.
 */
function TitleInput({
  control,
  field,
  className,
  ...props
}: Omit<ComponentProps<"textarea">, "name" | "ref" | "onChange" | "onBlur"> & {
  control: Control<ResearchFormInput>;
  field: UseFormRegisterReturn<"title">;
}) {
  const suggested = useSuggestedTitle(control);
  const title = useWatch({ control, name: "title" });
  const ref = useRef<HTMLTextAreaElement | null>(null);
  // Fit the height to the text (also for the placeholder, and when the window resizes);
  // max-height caps it and the rest scrolls.
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const fit = () => {
      el.style.height = "auto";
      el.style.height = `${el.scrollHeight + (el.offsetHeight - el.clientHeight)}px`;
    };
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, [title, suggested]);
  return (
    <textarea
      {...props}
      {...field}
      ref={(el) => {
        field.ref(el);
        ref.current = el;
      }}
      rows={1}
      placeholder={suggested || "Untitled research"}
      onKeyDown={(event) => {
        if (event.key === "Enter") event.preventDefault();
      }}
      className={cn(
        "w-full resize-none overflow-y-auto border-b border-input bg-transparent py-2 leading-tight outline-none [overflow-wrap:anywhere]",
        // py-2 + border-b on top of the lines.
        "max-h-[calc(6lh_+_1rem_+_1px)] md:max-h-[calc(4lh_+_1rem_+_1px)]",
        "transition-colors placeholder:text-muted-foreground/60 focus-visible:border-primary aria-invalid:border-destructive",
        className,
      )}
    />
  );
}

/** "Title (optional) · will be …" hint under the title. */
function TitleHint({
  id,
  control,
}: {
  id: string;
  control: Control<ResearchFormInput>;
}) {
  const title = useWatch({ control, name: "title" });
  const suggested = useSuggestedTitle(control);
  return (
    <p id={id} className="truncate text-xs text-muted-foreground">
      {title?.trim()
        ? "Title"
        : suggested
          ? `Title (optional) · will be “${suggested}”`
          : "Title (optional) · the first words of your text are used"}
    </p>
  );
}

/** Markdown character count. */
function MarkdownCount({ control }: { control: Control<ResearchFormInput> }) {
  const length = useWatch({ control, name: "markdown" })?.length ?? 0;
  return (
    <span
      className={cn(
        "text-xs tabular-nums",
        length > RESEARCH_LIMITS.markdownMax
          ? "text-destructive"
          : "text-muted-foreground",
      )}
    >
      {length.toLocaleString("en-US")} /{" "}
      {RESEARCH_LIMITS.markdownMax.toLocaleString("en-US")}
    </span>
  );
}

/** Small dot on a content tab when that field has something in it. */
function ContentDot({
  control,
  name,
}: {
  control: Control<ResearchFormInput>;
  name: "body" | "markdown";
}) {
  const value = useWatch({ control, name }) ?? "";
  const filled =
    name === "body"
      ? htmlToText(value).trim() !== "" || /<img\b/i.test(value)
      : value.trim() !== "";
  if (!filled) return null;
  return (
    <>
      <span aria-hidden className="size-1.5 rounded-full bg-primary" />
      <span className="sr-only">(has content)</span>
    </>
  );
}

/** "ltr" / "rtl" for the dir attribute. */
function dirOf(isLtr: boolean | undefined): "ltr" | "rtl" {
  return isLtr === false ? "rtl" : "ltr";
}

const LANGUAGES = [
  { isLtr: true, label: "English", hint: "Left to right" },
  { isLtr: false, label: "العربية", hint: "Right to left" },
] as const;

/** English / Arabic switch: sets how the research is written and shown. */
function LanguageToggle({
  labelId,
  value,
  onChange,
  disabled,
}: {
  labelId: string;
  value: boolean;
  onChange: (isLtr: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <div
      role="radiogroup"
      aria-labelledby={labelId}
      className="inline-flex h-10 w-full rounded-md border bg-muted/40 p-1"
    >
      {LANGUAGES.map((lang) => {
        const selected = value === lang.isLtr;
        return (
          <button
            key={lang.label}
            type="button"
            role="radio"
            aria-checked={selected}
            title={lang.hint}
            disabled={disabled}
            onClick={() => onChange(lang.isLtr)}
            className={cn(
              "flex-1 rounded-sm px-3 text-sm font-medium transition-colors focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none disabled:opacity-50",
              selected
                ? "bg-background text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            <span dir={lang.isLtr ? "ltr" : "rtl"}>{lang.label}</span>
          </button>
        );
      })}
    </div>
  );
}

/**
 * Write / Preview switch for the markdown, shown in the sticky save bar
 * while the Markdown tab is open (two toggle buttons; the chosen one is
 * pressed).
 */
function MarkdownViewSwitch({
  value,
  onChange,
  controls,
}: {
  value: "write" | "preview";
  onChange: (value: "write" | "preview") => void;
  /** ids of the panels it shows / hides. */
  controls: string;
}) {
  const options = [
    { value: "write", label: "Write", icon: PencilLineIcon },
    { value: "preview", label: "Preview", icon: EyeIcon },
  ] as const;
  return (
    <div
      role="group"
      aria-label="Markdown view"
      className="inline-flex h-10 shrink-0 items-center rounded-lg bg-muted p-[3px] sm:h-8"
    >
      {options.map(({ value: option, label, icon: Icon }) => (
        <button
          key={option}
          type="button"
          aria-pressed={value === option}
          aria-controls={controls}
          onClick={() => onChange(option)}
          className={cn(
            "inline-flex h-full items-center gap-1.5 rounded-md px-3 text-sm font-medium text-foreground/60 transition-colors hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none sm:px-2.5",
            value === option &&
              "bg-background text-foreground shadow-sm dark:bg-input/30",
          )}
        >
          <Icon aria-hidden className="size-4" />
          {label}
        </button>
      ))}
    </div>
  );
}

/** Rendered markdown (only mounted while the Preview tab is open). */
function MarkdownPreviewPane({
  control,
}: {
  control: Control<ResearchFormInput>;
}) {
  const [markdown, isLtr] = useWatch({ control, name: ["markdown", "isLtr"] });
  return (
    <div
      dir={dirOf(isLtr)}
      className="min-h-[40vh] rounded-md border bg-background p-5"
    >
      {markdown?.trim() ? (
        <LazyMarkdownPreview source={markdown} />
      ) : (
        <p className="text-sm text-muted-foreground">Nothing to preview yet.</p>
      )}
    </div>
  );
}

/**
 * Full-page research form (new research, and a research's page in Edit
 * mode): a large title, category + cover side by side, a tall rich-text
 * editor with highlighting, and markdown. Save sits in a bar pinned to the
 * bottom of the screen, which also holds the markdown's Write / Preview
 * switch; leaving with unsaved changes asks first.
 */
export function ResearchForm({
  research,
  categories = [],
}: {
  /** Set to edit this research; leave out to create one. */
  research?: Research;
  /** Existing categories, suggested while typing. */
  categories?: string[];
}) {
  const editing = Boolean(research);
  const ids = useId();
  const router = useRouter();
  const { pending, run } = useActionToast();
  // The version this form edits; a save is refused if the research changed
  // elsewhere since. Each save moves it forward.
  const [version, setVersion] = useState(research?.updatedAt ?? "");
  const [cover, setCover] = useState<CoverState>(() =>
    coverStateOf(research?.imagePath, research?.imageUrl),
  );
  const [optimizing, setOptimizing] = useState(false);
  const [tab, setTab] = useState<"write" | "preview">("write");
  // Open on markdown only when that's all the research has.
  const [contentTab, setContentTab] = useState(() =>
    research?.markdown?.trim() && !research.body?.trim() ? "markdown" : "text",
  );
  const markdownRef = useRef<HTMLTextAreaElement | null>(null);
  const markdownSectionRef = useRef<HTMLDivElement | null>(null);

  /**
   * Write / Preview from the save bar. If the markdown's top is scrolled
   * out of view, bring it back so the switch is visible.
   */
  function switchMarkdownView(next: "write" | "preview") {
    setTab(next);
    const section = markdownSectionRef.current;
    if (section && section.getBoundingClientRect().top < 0) {
      const reduce = window.matchMedia(
        "(prefers-reduced-motion: reduce)",
      ).matches;
      section.scrollIntoView({
        block: "start",
        behavior: reduce ? "auto" : "smooth",
      });
    }
  }
  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors, isDirty },
  } = useForm<ResearchFormInput, unknown, ResearchFormValues>({
    resolver: zodResolver(researchFormSchema),
    mode: "onBlur",
    reValidateMode: "onChange",
    defaultValues: defaultsOf(research),
  });
  // Direction of the title, text and markdown (English LTR / Arabic RTL).
  const dir = dirOf(useWatch({ control, name: "isLtr" }));
  // Bumped by "Discard changes" to reload the editor with the saved text
  // (the editor keeps its own content after it starts).
  const [editorKey, setEditorKey] = useState(0);

  const coverChanged =
    cover.kind === "new" ||
    (cover.kind === "none" && Boolean(research?.imagePath));
  const dirty = isDirty || coverChanged;
  const [saved, setSaved] = useState(false);

  // Leaving the page (refresh, close, typed URL) with unsaved changes asks
  // first. In-app links are covered by the Cancel button's confirm.
  useEffect(() => {
    if (!dirty || saved) return;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty, saved]);

  function onSubmit(values: ResearchFormValues) {
    run(
      () =>
        saveWithCover({
          cover,
          bucket: RESEARCH_IMAGES_BUCKET,
          createUpload: createResearchImageUpload,
          save: (coverPath) =>
            research
              ? updateResearch(research.id, values, coverPath, version)
              : createResearch(values, coverPath),
          discard: discardResearchImage,
        }),
      {
        success: editing ? "Research saved" : "Research created",
        onSuccess: (result) => {
          if ("updatedAt" in result && result.updatedAt) {
            setVersion(result.updatedAt);
          }
          setSaved(true);
          // Editing: the page reloads the saved research (and remounts the
          // form with it). Creating: open the new research.
          if (editing) router.refresh();
          else router.push(researchPath(result.id));
        },
      },
    );
  }

  const busy = pending || optimizing;
  const markdownField = register("markdown");

  return (
    <form
      className="flex min-w-0 flex-col gap-7"
      onSubmit={handleSubmit(onSubmit, (invalid) => {
        // A markdown error on the hidden tab: bring it into view.
        if (invalid.markdown && !invalid.body) {
          setContentTab("markdown");
          setTab("write");
        }
      })}
      noValidate
    >
      {/* Title */}
      <div className="grid gap-1.5">
        <Label htmlFor={`${ids}-title`} className="sr-only">
          Title
        </Label>
        <TitleInput
          control={control}
          field={register("title")}
          id={`${ids}-title`}
          autoComplete="off"
          maxLength={RESEARCH_LIMITS.titleMax}
          aria-invalid={Boolean(errors.title)}
          aria-describedby={`${ids}-title-hint`}
          readOnly={pending}
          dir={dir}
          className="font-heading text-2xl font-semibold tracking-tight md:text-4xl"
        />
        <TitleHint id={`${ids}-title-hint`} control={control} />
        <FieldError message={errors.title?.message} />
      </div>

      {/* Category + cover */}
      <div className="grid gap-5 md:grid-cols-[minmax(0,18rem)_minmax(0,1fr)]">
        <div className="grid content-start gap-2">
          <Label htmlFor={`${ids}-category`}>
            Category
            <span aria-hidden className="text-destructive">
              *
            </span>
          </Label>
          <Input
            id={`${ids}-category`}
            autoComplete="off"
            list={`${ids}-categories`}
            maxLength={RESEARCH_LIMITS.categoryMax}
            placeholder="e.g. AI"
            aria-invalid={Boolean(errors.category)}
            readOnly={pending}
            className="h-10"
            {...register("category")}
          />
          <datalist id={`${ids}-categories`}>
            {categories.map((c) => (
              <option key={c} value={c} />
            ))}
          </datalist>
          <FieldError message={errors.category?.message} />
          <Label id={`${ids}-language`} className="mt-3">
            Language
          </Label>
          <Controller
            control={control}
            name="isLtr"
            render={({ field }) => (
              <LanguageToggle
                labelId={`${ids}-language`}
                value={field.value}
                onChange={field.onChange}
                disabled={pending}
              />
            )}
          />
          <Label htmlFor={`${ids}-speaker`} className="mt-3">
            Speaker{" "}
            <span className="font-normal text-muted-foreground">
              (optional)
            </span>
          </Label>
          <Input
            id={`${ids}-speaker`}
            autoComplete="off"
            maxLength={RESEARCH_LIMITS.speakerMax}
            placeholder="Who presented it"
            aria-invalid={Boolean(errors.speaker)}
            readOnly={pending}
            dir={dir}
            className="h-10"
            {...register("speaker")}
          />
          <FieldError message={errors.speaker?.message} />
        </div>
        <div className="grid content-start gap-2">
          <Label htmlFor={`${ids}-cover`}>Cover image</Label>
          <CoverImageField
            id={`${ids}-cover`}
            value={cover}
            onChange={setCover}
            limits={RESEARCH_IMAGE_LIMITS}
            disabled={pending}
            onBusyChange={setOptimizing}
          />
        </div>
      </div>

      {/* References: a small rich-text box for a few bullets and links. */}
      <div className="grid gap-2">
        <Label id={`${ids}-references-label`}>
          References{" "}
          <span className="font-normal text-muted-foreground">
            (optional · paste or type links, they become clickable)
          </span>
        </Label>
        <div dir={dir} className="min-w-0">
          <Controller
            key={editorKey}
            control={control}
            name="references"
            render={({ field }) => (
              <RichTextEditor
                value={field.value}
                onChange={field.onChange}
                onBlur={field.onBlur}
                disabled={pending}
                invalid={Boolean(errors.references)}
                aria-labelledby={`${ids}-references-label`}
                allowLinks
                allowHighlight={false}
                contentClassName="[&_.ProseMirror]:min-h-20 [&_.ProseMirror]:text-sm"
              />
            )}
          />
        </div>
        <FieldError message={errors.references?.message} />
      </div>

      {/* Content: the rich text and the markdown share one spot, switched by
          tabs. Both stay mounted (forceMount) so each keeps its value and
          stays registered while the other is shown; both are saved. */}
      <Tabs value={contentTab} onValueChange={setContentTab} className="gap-3">
        <TabsList variant="line" aria-label="Research content">
          <TabsTrigger value="text" id={`${ids}-body-label`}>
            Research text
            <ContentDot control={control} name="body" />
          </TabsTrigger>
          <TabsTrigger value="markdown">
            Markdown
            <ContentDot control={control} name="markdown" />
          </TabsTrigger>
        </TabsList>
        {/* Shown on both tabs: "write one or the other" spans both fields. */}
        <FieldError message={errors.body?.message} />

        <TabsContent
          value="text"
          forceMount
          className="grid gap-2 data-[state=inactive]:hidden"
        >
          {/* The editor's writing area takes its direction from here. */}
          <div dir={dir} className="min-w-0">
            <Controller
              key={editorKey}
              control={control}
              name="body"
              render={({ field }) => (
                <RichTextEditor
                  value={field.value}
                  onChange={field.onChange}
                  onBlur={field.onBlur}
                  disabled={pending}
                  invalid={Boolean(errors.body)}
                  aria-labelledby={`${ids}-body-label`}
                  contentClassName="[&_.ProseMirror]:min-h-[55vh] [&_.ProseMirror]:text-base"
                />
              )}
            />
          </div>
        </TabsContent>

        <TabsContent
          ref={markdownSectionRef}
          value="markdown"
          forceMount
          className="grid scroll-mt-20 gap-2 data-[state=inactive]:hidden"
        >
          <div className="flex items-end justify-between gap-3">
            <Label htmlFor={`${ids}-markdown`}>
              Markdown{" "}
              <span className="font-normal text-muted-foreground">
                (shown after the research text)
              </span>
            </Label>
            <MarkdownCount control={control} />
          </div>
          {/* Write / Preview is switched from the save bar below, so it's
              always in reach. The textarea stays mounted while previewing,
              so it keeps its value and stays registered. */}
          <div
            id={`${ids}-markdown-write`}
            className={cn(tab !== "write" && "hidden")}
          >
            <MarkdownToolbar textareaRef={markdownRef} disabled={pending} />
            <Textarea
              id={`${ids}-markdown`}
              rows={18}
              spellCheck={false}
              placeholder={
                "## Sources\n- …\n\nMark ==important== text with the highlighter."
              }
              aria-invalid={Boolean(errors.markdown)}
              readOnly={pending}
              dir={dir}
              className="min-h-[40vh] rounded-t-none font-mono text-sm leading-relaxed"
              {...markdownField}
              ref={(el) => {
                markdownField.ref(el);
                markdownRef.current = el;
              }}
              onKeyDown={(event) => {
                handleMarkdownShortcut(event);
              }}
            />
            <MarkdownSelectionToolbar textareaRef={markdownRef} />
          </div>
          {tab === "preview" ? (
            <div id={`${ids}-markdown-preview`}>
              <MarkdownPreviewPane control={control} />
            </div>
          ) : null}
          <FieldError message={errors.markdown?.message} />
        </TabsContent>
      </Tabs>

      {/* Save bar: pinned to the bottom of the screen while the form is in
          view, resting at the end of the form otherwise. */}
      <div className="sticky bottom-0 z-20 -mx-4 border-t bg-background/90 px-4 py-3 backdrop-blur supports-[backdrop-filter]:bg-background/75 sm:-mx-6 sm:px-6">
        <div className="flex items-center justify-between gap-3">
          {contentTab === "markdown" ? (
            <MarkdownViewSwitch
              value={tab}
              onChange={switchMarkdownView}
              controls={`${ids}-markdown-write ${ids}-markdown-preview`}
            />
          ) : null}
          <p
            aria-live="polite"
            className={cn(
              "min-w-0 flex-1 truncate text-sm text-muted-foreground",
              // On phones the switch takes this spot.
              contentTab === "markdown" && "max-sm:sr-only",
            )}
          >
            {pending
              ? "Saving…"
              : optimizing
                ? "Optimizing image…"
                : dirty
                  ? "Unsaved changes"
                  : editing
                    ? "All changes saved"
                    : "Start writing your research"}
          </p>
          <div className="flex shrink-0 items-center gap-2">
            {editing ? (
              <Button
                type="button"
                variant="outline"
                disabled={pending || !dirty}
                onClick={() => {
                  if (!window.confirm("Discard your unsaved changes?")) return;
                  reset(defaultsOf(research));
                  setCover(
                    coverStateOf(research?.imagePath, research?.imageUrl),
                  );
                  setEditorKey((k) => k + 1);
                }}
              >
                Discard changes
              </Button>
            ) : (
              <Button
                variant="outline"
                asChild
                className={cn(pending && "pointer-events-none opacity-50")}
              >
                <Link
                  href={publicPath("researches")}
                  onClick={(event) => {
                    if (
                      dirty &&
                      !window.confirm("Discard your unsaved changes?")
                    ) {
                      event.preventDefault();
                    }
                  }}
                >
                  Cancel
                </Link>
              </Button>
            )}
            <Button
              type="submit"
              loading={pending}
              disabled={busy || (editing && !dirty)}
            >
              {pending
                ? "Saving…"
                : editing
                  ? "Save changes"
                  : "Create research"}
            </Button>
          </div>
        </div>
      </div>
    </form>
  );
}
