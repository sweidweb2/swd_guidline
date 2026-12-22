"use client";

import { useEffect, useId, useRef, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { CloudUploadIcon, XIcon } from "lucide-react";
import { useRouter } from "nextjs-toploader/app";
import { useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";

import {
  createDocument,
  createDocumentUpload,
  discardDocumentUpload,
} from "@/actions/documents";
import { DocumentCategoryFields } from "@/components/documents/document-category-fields";
import { FieldError } from "@/components/forms/field-error";
import { FileIconTile } from "@/components/pricing-files/file-icon";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import {
  DOCUMENT_ACCEPT,
  DOCUMENT_LIMITS,
  DOCUMENT_TYPES_LABEL,
  DOCUMENTS_BUCKET,
} from "@/constants/documents";
import { formatBytes } from "@/lib/format-bytes";
import {
  signedUploadUrl,
  UploadAbortedError,
  uploadWithProgress,
} from "@/lib/storage/upload-with-progress";
import { cn } from "@/lib/utils";
import {
  checkDocumentFile,
  documentAddFormSchema,
  type DocumentAddFormInput,
  type DocumentAddFormValues,
} from "@/validations/document";
import { resolveInspirationCategory } from "@/validations/inspiration";

type Item = {
  key: string;
  file: File;
  status: "ready" | "uploading" | "saving" | "error";
  /** 0–1 */
  progress: number;
  error?: string;
};

/**
 * Add documents: one category for every picked file. Files go one by one
 * straight to Storage (signed URL, with progress), each saved as soon as it
 * is uploaded. Saved files leave the list; failed ones stay to try again.
 * Mount it to open it.
 */
export function DocumentUploadDialog({
  onClose,
  categories,
  defaultCategory,
  remaining,
}: {
  onClose: () => void;
  categories: string[];
  defaultCategory: string;
  /** Documents that still fit on the page. */
  remaining: number;
}) {
  const ids = useId();
  const router = useRouter();
  const [items, setItems] = useState<Item[]>([]);
  const [busy, setBusy] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [filesError, setFilesError] = useState<string | null>(null);
  const controller = useRef<AbortController | null>(null);
  const room = Math.min(DOCUMENT_LIMITS.maxBatch, remaining) - items.length;

  const {
    control,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<DocumentAddFormInput, unknown, DocumentAddFormValues>({
    resolver: zodResolver(documentAddFormSchema),
    defaultValues: { categoryKey: defaultCategory, customCategory: "" },
  });
  const categoryKey = useWatch({ control, name: "categoryKey" });
  const customCategory = useWatch({ control, name: "customCategory" });

  // Leaving mid-upload loses the file: ask first.
  useEffect(() => {
    if (!busy) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [busy]);

  // Navigating away inside the app stops the running upload.
  useEffect(() => () => controller.current?.abort(), []);

  function patch(key: string, changes: Partial<Item>) {
    setItems((prev) =>
      prev.map((it) => (it.key === key ? { ...it, ...changes } : it)),
    );
  }

  function addFiles(list: FileList) {
    if (busy) return;
    const accepted: Item[] = [];
    const problems: string[] = [];
    for (const file of Array.from(list)) {
      const problem = checkDocumentFile(file);
      if (problem) problems.push(`${file.name}: ${problem}`);
      else if (accepted.length >= room)
        problems.push(`${file.name}: no room left`);
      else
        accepted.push({
          key: crypto.randomUUID(),
          file,
          status: "ready",
          progress: 0,
        });
    }
    setItems((prev) => [...prev, ...accepted]);
    setFilesError(problems.length > 0 ? problems.join("\n") : null);
  }

  /** Uploads and saves one file. Throws with a message to show on failure. */
  async function uploadOne(item: Item, category: string, signal: AbortSignal) {
    patch(item.key, { status: "uploading", progress: 0, error: undefined });
    const prepared = await createDocumentUpload({
      name: item.file.name,
      size: item.file.size,
    });
    if (prepared.status !== "success") throw new Error(prepared.message);

    try {
      await uploadWithProgress({
        signedUrl: signedUploadUrl(
          DOCUMENTS_BUCKET,
          prepared.path,
          prepared.token,
        ),
        file: item.file,
        fileName: item.file.name,
        contentType: prepared.contentType,
        signal,
        onProgress: (progress) => patch(item.key, { progress }),
      });
      patch(item.key, { status: "saving", progress: 1 });
      const saved = await createDocument({
        category,
        name: item.file.name,
        path: prepared.path,
      });
      if (saved.status !== "success") throw new Error(saved.message);
    } catch (error) {
      // Removes the object only if no row was saved for it.
      void discardDocumentUpload(prepared.path).catch(() => undefined);
      throw error;
    }
  }

  async function onSubmit(values: DocumentAddFormValues) {
    if (busy) return;
    if (items.length === 0) {
      setFilesError("Choose at least one file");
      return;
    }
    const category = resolveInspirationCategory(
      values.categoryKey,
      values.customCategory,
    );
    const abort = new AbortController();
    controller.current = abort;
    setFilesError(null);
    setBusy(true);

    let uploaded = 0;
    let failed = 0;
    for (const item of items) {
      if (abort.signal.aborted) break;
      try {
        await uploadOne(item, category, abort.signal);
        uploaded += 1;
        setItems((prev) => prev.filter((it) => it.key !== item.key));
      } catch (error) {
        if (error instanceof UploadAbortedError) {
          patch(item.key, { status: "ready", progress: 0 });
          break;
        }
        failed += 1;
        patch(item.key, {
          status: "error",
          error: error instanceof Error ? error.message : "Upload failed",
        });
      }
    }

    controller.current = null;
    setBusy(false);
    if (uploaded > 0) {
      toast.success(
        uploaded === 1 ? "Document added" : `${uploaded} documents added`,
      );
      router.refresh();
    }
    if (failed === 0 && !abort.signal.aborted) onClose();
  }

  return (
    <Dialog open onOpenChange={(next) => !next && !busy && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Add documents</DialogTitle>
          <DialogDescription>
            Every file you add here goes in the same category.
          </DialogDescription>
        </DialogHeader>
        <form
          className="grid min-w-0 gap-4"
          onSubmit={(event) => void handleSubmit(onSubmit)(event)}
          noValidate
        >
          <DocumentCategoryFields
            id={ids}
            categories={categories}
            value={categoryKey}
            onChange={(v) =>
              setValue("categoryKey", v, { shouldValidate: true })
            }
            customValue={customCategory ?? ""}
            onCustomChange={(v) =>
              setValue("customCategory", v, { shouldValidate: true })
            }
            errors={{
              categoryKey: errors.categoryKey?.message,
              customCategory: errors.customCategory?.message,
            }}
            disabled={busy}
          />

          <div className="grid min-w-0 gap-2">
            <Label htmlFor={`${ids}-files`}>Files</Label>
            <label
              htmlFor={`${ids}-files`}
              onDragOver={(e) => {
                e.preventDefault();
                if (!busy) setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragging(false);
                addFiles(e.dataTransfer.files);
              }}
              className={cn(
                "flex cursor-pointer flex-col items-center gap-2 rounded-xl border-2 border-dashed border-border bg-card/60 px-4 py-6 text-center transition-colors focus-within:border-primary/60 hover:border-primary/60 hover:bg-primary/5",
                dragging && "border-primary bg-primary/10",
                busy && "pointer-events-none opacity-60",
              )}
            >
              <CloudUploadIcon className="size-6 text-muted-foreground" />
              <span className="text-sm font-medium text-foreground">
                {dragging
                  ? "Drop to add"
                  : "Drop files here or click to browse"}
              </span>
              <span className="text-xs text-muted-foreground">
                {DOCUMENT_TYPES_LABEL} · up to{" "}
                {DOCUMENT_LIMITS.maxBytes / 1024 / 1024} MB each ·{" "}
                {DOCUMENT_LIMITS.maxBatch} at a time
              </span>
              <input
                id={`${ids}-files`}
                type="file"
                multiple
                accept={DOCUMENT_ACCEPT}
                disabled={busy}
                className="sr-only"
                onChange={(e) => {
                  if (e.target.files) addFiles(e.target.files);
                  e.target.value = "";
                }}
              />
            </label>
            <div className="break-words whitespace-pre-line">
              <FieldError message={filesError ?? undefined} />
            </div>
          </div>

          {items.length > 0 ? (
            <ul className="grid min-w-0 gap-3" aria-live="polite">
              {items.map((item) => (
                <li key={item.key} className="flex min-w-0 items-center gap-3">
                  <FileIconTile name={item.file.name} className="size-10" />
                  <div className="min-w-0 flex-1">
                    <p
                      dir="auto"
                      className="truncate text-sm font-medium text-foreground"
                      title={item.file.name}
                    >
                      {item.file.name}
                    </p>
                    {item.status === "error" ? (
                      <p className="text-xs text-destructive">{item.error}</p>
                    ) : (
                      <p className="text-xs text-muted-foreground tabular-nums">
                        {item.status === "ready" && formatBytes(item.file.size)}
                        {item.status === "uploading" &&
                          `${Math.round(item.progress * 100)}% of ${formatBytes(item.file.size)}`}
                        {item.status === "saving" && "Saving…"}
                      </p>
                    )}
                    {item.status === "uploading" || item.status === "saving" ? (
                      <div
                        role="progressbar"
                        aria-label={`Upload progress of ${item.file.name}`}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-valuenow={Math.round(item.progress * 100)}
                        className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-muted"
                      >
                        <div
                          className="h-full rounded-full bg-primary transition-[width] duration-200 ease-out"
                          style={{ width: `${item.progress * 100}%` }}
                        />
                      </div>
                    ) : null}
                  </div>
                  {busy ? null : (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="size-9 shrink-0"
                      aria-label={`Remove ${item.file.name}`}
                      onClick={() =>
                        setItems((prev) =>
                          prev.filter((it) => it.key !== item.key),
                        )
                      }
                    >
                      <XIcon />
                    </Button>
                  )}
                </li>
              ))}
            </ul>
          ) : null}

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => (busy ? controller.current?.abort() : onClose())}
            >
              {busy ? "Stop" : "Cancel"}
            </Button>
            <Button type="submit" loading={busy}>
              {busy ? "Uploading…" : "Upload"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
