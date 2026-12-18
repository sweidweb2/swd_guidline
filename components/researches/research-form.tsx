"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter } from "nextjs-toploader/app";
import { Controller, useForm, useWatch } from "react-hook-form";

import {
  createResearch,
  createResearchImageUpload,
  discardResearchImage,
  updateResearch,
} from "@/actions/researches";
import {
  CoverImageField,
  type CoverState,
} from "@/components/forms/cover-image-field";
import { FieldError } from "@/components/forms/field-error";
import { MarkdownSelectionToolbar } from "@/components/markdown/markdown-selection-toolbar";
import {
  handleMarkdownShortcut,
  MarkdownToolbar,
} from "@/components/markdown/markdown-toolbar";
import { MarkdownPreview } from "@/components/prompts/markdown-preview";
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
import { createPublicClient } from "@/lib/supabase/public-browser";
import { cn } from "@/lib/utils";
import type { Research } from "@/types/research";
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
  };
}

function coverOf(research?: Research): CoverState {
  return research?.imagePath
    ? { kind: "existing", path: research.imagePath, url: research.imageUrl }
    : { kind: "none" };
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

/** Uploads a new cover; returns its path, the kept one, or null. */
async function saveCover(
  cover: CoverState,
): Promise<
  | { ok: true; path: string | null; uploaded: string | null }
  | { ok: false; message: string }
> {
  if (cover.kind === "none") return { ok: true, path: null, uploaded: null };
  if (cover.kind === "existing")
    return { ok: true, path: cover.path, uploaded: null };

  const upload = await createResearchImageUpload(cover.ext);
  if (upload.status !== "success")
    return { ok: false, message: upload.message };
  const { error } = await createPublicClient()
    .storage.from(RESEARCH_IMAGES_BUCKET)
    .uploadToSignedUrl(upload.path, upload.token, cover.blob, {
      contentType: cover.mime,
      cacheControl: "31536000",
    });
  if (error) {
    return { ok: false, message: `Image upload failed: ${error.message}` };
  }
  return { ok: true, path: upload.path, uploaded: upload.path };
}

/**
 * Full-page research form (new research, and a research's page in Edit
 * mode): a large title, category + cover side by side, a tall rich-text
 * editor with highlighting, and markdown with Write / Preview tabs. Save sits
 * in a bar pinned to the bottom of the screen; leaving with unsaved changes
 * asks first.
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
  const [cover, setCover] = useState<CoverState>(() => coverOf(research));
  const [optimizing, setOptimizing] = useState(false);
  const [tab, setTab] = useState("write");
  const markdownRef = useRef<HTMLTextAreaElement | null>(null);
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
  const [title, body, markdown] = useWatch({
    control,
    name: ["title", "body", "markdown"],
  });
  const suggestedTitle = useMemo(
    () => autoTitle(htmlToText(body ?? "") || markdownToPlain(markdown ?? "")),
    [body, markdown],
  );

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
      async () => {
        const stored = await saveCover(cover);
        if (!stored.ok) {
          return { status: "error" as const, message: stored.message };
        }
        const result = research
          ? await updateResearch(research.id, values, stored.path)
          : await createResearch(values, stored.path);
        // The research wasn't saved: don't leave the new file behind.
        if (result.status !== "success" && stored.uploaded) {
          await discardResearchImage(stored.uploaded);
        }
        return result;
      },
      {
        success: editing ? "Research saved" : "Research created",
        onSuccess: (result) => {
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
  const mdLength = markdown?.length ?? 0;

  return (
    <form
      className="flex min-w-0 flex-col gap-7"
      onSubmit={handleSubmit(onSubmit)}
      noValidate
    >
      {/* Title */}
      <div className="grid gap-1.5">
        <Label htmlFor={`${ids}-title`} className="sr-only">
          Title
        </Label>
        <Input
          id={`${ids}-title`}
          autoComplete="off"
          maxLength={RESEARCH_LIMITS.titleMax}
          placeholder={suggestedTitle || "Untitled research"}
          aria-invalid={Boolean(errors.title)}
          aria-describedby={`${ids}-title-hint`}
          readOnly={pending}
          className="h-auto rounded-none border-0 border-b bg-transparent px-0 py-2 font-heading text-2xl font-semibold tracking-tight shadow-none placeholder:text-muted-foreground/60 focus-visible:border-primary focus-visible:ring-0 md:text-4xl dark:bg-transparent"
          {...register("title")}
        />
        <p
          id={`${ids}-title-hint`}
          className="truncate text-xs text-muted-foreground"
        >
          {title?.trim()
            ? "Title"
            : suggestedTitle
              ? `Title (optional) · will be “${suggestedTitle}”`
              : "Title (optional) · the first words of your text are used"}
        </p>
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

      {/* Rich text */}
      <div className="grid gap-2">
        <Label id={`${ids}-body-label`}>Research text</Label>
        <Controller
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
        <FieldError message={errors.body?.message} />
      </div>

      {/* Markdown */}
      <div className="grid gap-2">
        <div className="flex items-end justify-between gap-3">
          <Label htmlFor={`${ids}-markdown`}>
            Markdown{" "}
            <span className="font-normal text-muted-foreground">
              (optional)
            </span>
          </Label>
          <span
            className={cn(
              "text-xs tabular-nums",
              mdLength > RESEARCH_LIMITS.markdownMax
                ? "text-destructive"
                : "text-muted-foreground",
            )}
          >
            {mdLength.toLocaleString("en-US")} /{" "}
            {RESEARCH_LIMITS.markdownMax.toLocaleString("en-US")}
          </span>
        </div>
        <Tabs value={tab} onValueChange={setTab}>
          <TabsList>
            <TabsTrigger value="write">Write</TabsTrigger>
            <TabsTrigger value="preview">Preview</TabsTrigger>
          </TabsList>
          {/* forceMount keeps the textarea registered while previewing. */}
          <TabsContent
            value="write"
            forceMount
            className="data-[state=inactive]:hidden"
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
          </TabsContent>
          <TabsContent value="preview">
            <div className="min-h-[40vh] rounded-md border bg-background p-5">
              {markdown?.trim() ? (
                <MarkdownPreview source={markdown} />
              ) : (
                <p className="text-sm text-muted-foreground">
                  Nothing to preview yet.
                </p>
              )}
            </div>
          </TabsContent>
        </Tabs>
        <FieldError message={errors.markdown?.message} />
      </div>

      {/* Save bar: pinned to the bottom of the screen while the form is in
          view, resting at the end of the form otherwise. */}
      <div className="sticky bottom-0 z-20 -mx-4 border-t bg-background/90 px-4 py-3 backdrop-blur supports-[backdrop-filter]:bg-background/75 sm:-mx-6 sm:px-6">
        <div className="flex items-center justify-between gap-3">
          <p
            aria-live="polite"
            className="min-w-0 truncate text-sm text-muted-foreground"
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
                  setCover(coverOf(research));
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
