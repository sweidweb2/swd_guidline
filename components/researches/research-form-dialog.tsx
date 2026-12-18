"use client";

import { useId, useMemo, useRef, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import {
  RESEARCH_IMAGE_LIMITS,
  RESEARCH_IMAGES_BUCKET,
  RESEARCH_LIMITS,
} from "@/constants/researches";
import { researchPath } from "@/constants/routes";
import { useActionToast } from "@/hooks/use-action-toast";
import { autoTitle, markdownToPlain } from "@/lib/researches/text";
import { createPublicClient } from "@/lib/supabase/public-browser";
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
 * Create or edit a research: optional title (else the first words of the
 * text), category, cover image, rich text with highlighting, and optional
 * markdown with Write / Preview tabs.
 */
export function ResearchFormDialog({
  open,
  onOpenChange,
  research,
  categories = [],
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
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
    formState: { errors },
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

  function close() {
    reset(defaultsOf(research));
    setCover(coverOf(research));
    setTab("write");
  }

  function onSubmit(values: ResearchFormValues) {
    run(
      async () => {
        const saved = await saveCover(cover);
        if (!saved.ok) {
          return { status: "error" as const, message: saved.message };
        }
        const result = research
          ? await updateResearch(research.id, values, saved.path)
          : await createResearch(values, saved.path);
        // The research wasn't saved: don't leave the new file behind.
        if (result.status !== "success" && saved.uploaded) {
          await discardResearchImage(saved.uploaded);
        }
        return result;
      },
      {
        success: editing ? "Research saved" : "Research created",
        onSuccess: (result) => {
          onOpenChange(false);
          if (editing) {
            router.refresh();
          } else {
            reset(defaultsOf());
            setCover({ kind: "none" });
            setTab("write");
            router.push(researchPath(result.id));
          }
        },
      },
    );
  }

  const busy = pending || optimizing;
  const markdownField = register("markdown");
  const mdLength = markdown?.length ?? 0;

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (pending) return;
        onOpenChange(next);
        if (!next) close();
      }}
    >
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>
            {editing ? "Edit research" : "New research"}
          </DialogTitle>
          <DialogDescription>
            Only you can see your researches. Write formatted text, highlight
            what matters, and add markdown if you like.
          </DialogDescription>
        </DialogHeader>
        <form
          className="grid gap-5"
          onSubmit={handleSubmit(onSubmit)}
          noValidate
        >
          <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_14rem]">
            <div className="grid gap-2">
              <Label htmlFor={`${ids}-title`}>Title</Label>
              <Input
                id={`${ids}-title`}
                autoComplete="off"
                maxLength={RESEARCH_LIMITS.titleMax}
                placeholder={suggestedTitle || "Taken from your text if empty"}
                aria-invalid={Boolean(errors.title)}
                aria-describedby={`${ids}-title-hint`}
                disabled={pending}
                {...register("title")}
              />
              <p
                id={`${ids}-title-hint`}
                className="truncate text-xs text-muted-foreground"
              >
                {title?.trim()
                  ? "Optional"
                  : suggestedTitle
                    ? `Optional · will be “${suggestedTitle}”`
                    : "Optional · the first words of your text are used"}
              </p>
              <FieldError message={errors.title?.message} />
            </div>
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
                disabled={pending}
                {...register("category")}
              />
              <datalist id={`${ids}-categories`}>
                {categories.map((c) => (
                  <option key={c} value={c} />
                ))}
              </datalist>
              <FieldError message={errors.category?.message} />
            </div>
          </div>

          <div className="grid gap-2">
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
                  contentClassName="[&_.ProseMirror]:min-h-56"
                />
              )}
            />
            <FieldError message={errors.body?.message} />
          </div>

          <div className="grid gap-2">
            <div className="flex items-end justify-between gap-3">
              <Label htmlFor={`${ids}-markdown`}>
                Markdown{" "}
                <span className="font-normal text-muted-foreground">
                  (optional)
                </span>
              </Label>
              <span
                className={
                  mdLength > RESEARCH_LIMITS.markdownMax
                    ? "text-xs text-destructive tabular-nums"
                    : "text-xs text-muted-foreground tabular-nums"
                }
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
                  rows={10}
                  spellCheck={false}
                  placeholder={
                    "## Sources\n- …\n\nMark ==important== text with the highlighter."
                  }
                  aria-invalid={Boolean(errors.markdown)}
                  disabled={pending}
                  className="min-h-48 rounded-t-none font-mono text-[0.82rem] leading-relaxed"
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
                <div className="min-h-48 rounded-md border bg-background p-4">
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

          {/* Pinned to the bottom of the dialog: the form can be tall, so
              Save stays in reach while scrolling. */}
          <DialogFooter className="sticky bottom-0 z-10 bg-muted/95 backdrop-blur supports-[backdrop-filter]:bg-muted/80">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                onOpenChange(false);
                close();
              }}
              disabled={pending}
            >
              Cancel
            </Button>
            <Button type="submit" loading={pending} disabled={busy}>
              {pending
                ? "Saving…"
                : editing
                  ? "Save research"
                  : "Create research"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
