"use client";

import { useEffect, useId, useRef, useState, type DragEvent } from "react";
import { CheckIcon, CloudUploadIcon, RotateCwIcon, XIcon } from "lucide-react";
import { useRouter } from "nextjs-toploader/app";
import { toast } from "sonner";

import { FileIconTile } from "@/components/pricing-files/file-icon";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { formatBytes } from "@/lib/format-bytes";
import {
  signedUploadUrl,
  UploadAbortedError,
  uploadWithProgress,
} from "@/lib/storage/upload-with-progress";
import { cn } from "@/lib/utils";

type Status = "queued" | "uploading" | "saving" | "done" | "error";

type Item = {
  key: string;
  file: File;
  /** 0–1 */
  progress: number;
  status: Status;
  error?: string;
};

const ACTIVE: Status[] = ["queued", "uploading", "saving"];

function ProgressLine({
  value,
  tone = "primary",
  label,
}: {
  /** 0–1 */
  value: number;
  tone?: "primary" | "done" | "error";
  label: string;
}) {
  const pct = Math.round(value * 100);
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={pct}
      className="h-1.5 w-full overflow-hidden rounded-full bg-muted"
    >
      <div
        className={cn(
          "h-full rounded-full transition-[width] duration-200 ease-out",
          tone === "primary" && "bg-primary",
          tone === "done" && "bg-emerald-500",
          tone === "error" && "bg-destructive",
        )}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}

type Failure = { status: "error" | "validation_error"; message: string };

export type FileUploadConfig = {
  bucket: string;
  /** The file input's `accept`. */
  accept: string;
  /** "PDF, DOC, …" for the hint. */
  typesLabel: string;
  limits: { maxBytes: number; maxFiles: number; maxBatch: number };
  /** What holds the files, for messages: "pricing", "research"… */
  owner: string;
  /** What is uploaded: "file", "document"… */
  noun: string;
  /** Client-side check: an error message, or null when the file is fine. */
  check: (file: { name: string; size: number }) => string | null;
};

/** The three server steps of an upload. */
export type FileUploadSteps = {
  /** Checks the file and returns a one-time signed upload. */
  prepare: (file: {
    name: string;
    size: number;
  }) => Promise<
    | { status: "success"; path: string; token: string; contentType: string }
    | Failure
  >;
  /** Saves the uploaded file's row. */
  confirm: (upload: {
    path: string;
    name: string;
  }) => Promise<{ status: "success" } | Failure>;
  /** Removes an upload that never got a row. */
  discard: (path: string) => Promise<void>;
};

/** Drop zone + upload queue, one file at a time. */
export function FileUploader({
  config,
  steps,
  fileCount,
}: {
  config: FileUploadConfig;
  steps: FileUploadSteps;
  /** Files there already are (for the cap). */
  fileCount: number;
}) {
  const { bucket, accept, typesLabel, limits, owner, noun, check } = config;
  const ids = useId();
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [items, setItems] = useState<Item[]>([]);
  const [dragging, setDragging] = useState(false);
  const itemsRef = useRef<Item[]>([]);
  const running = useRef(false);
  const controllers = useRef(new Map<string, AbortController>());

  function commit(next: Item[]) {
    itemsRef.current = next;
    setItems(next);
  }
  function patch(key: string, changes: Partial<Item>) {
    commit(
      itemsRef.current.map((it) =>
        it.key === key ? { ...it, ...changes } : it,
      ),
    );
  }

  const busy = items.some((it) => ACTIVE.includes(it.status));

  // Leaving mid-upload loses the file: ask first.
  useEffect(() => {
    if (!busy) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [busy]);

  async function uploadOne(item: Item): Promise<boolean> {
    const controller = new AbortController();
    controllers.current.set(item.key, controller);
    patch(item.key, { status: "uploading", progress: 0, error: undefined });

    const prepared = await steps.prepare({
      name: item.file.name,
      size: item.file.size,
    });
    if (prepared.status !== "success") {
      patch(item.key, { status: "error", error: prepared.message });
      return false;
    }

    try {
      await uploadWithProgress({
        signedUrl: signedUploadUrl(bucket, prepared.path, prepared.token),
        file: item.file,
        fileName: item.file.name,
        contentType: prepared.contentType,
        signal: controller.signal,
        onProgress: (progress) => patch(item.key, { progress }),
      });
    } catch (error) {
      void steps.discard(prepared.path);
      if (error instanceof UploadAbortedError) {
        commit(itemsRef.current.filter((it) => it.key !== item.key));
      } else {
        patch(item.key, {
          status: "error",
          error: error instanceof Error ? error.message : "Upload failed",
        });
      }
      return false;
    } finally {
      controllers.current.delete(item.key);
    }

    patch(item.key, { status: "saving", progress: 1 });
    const saved = await steps.confirm({
      path: prepared.path,
      name: item.file.name,
    });
    if (saved.status !== "success") {
      // Removes the object only if no row was saved for it.
      void steps.discard(prepared.path);
      patch(item.key, { status: "error", error: saved.message });
      return false;
    }
    patch(item.key, { status: "done" });
    return true;
  }

  async function drain() {
    if (running.current) return;
    running.current = true;
    let uploaded = 0;
    try {
      for (;;) {
        const next = itemsRef.current.find((it) => it.status === "queued");
        if (!next) break;
        if (await uploadOne(next)) uploaded += 1;
      }
    } finally {
      running.current = false;
    }
    if (uploaded > 0) {
      toast.success(
        uploaded === 1
          ? `${noun.charAt(0).toUpperCase()}${noun.slice(1)} uploaded`
          : `${uploaded} ${noun}s uploaded`,
      );
      router.refresh();
      // Let the finished rows show their check for a moment.
      window.setTimeout(() => {
        commit(itemsRef.current.filter((it) => it.status !== "done"));
      }, 1500);
    }
  }

  function addFiles(list: FileList | File[]) {
    const picked = Array.from(list);
    if (picked.length === 0) return;
    const active = itemsRef.current.filter((it) =>
      ACTIVE.includes(it.status),
    ).length;
    const room = limits.maxFiles - fileCount - active;

    if (picked.length > limits.maxBatch) {
      toast.error(`Pick at most ${limits.maxBatch} files at a time`);
      return;
    }
    if (room <= 0) {
      toast.error(`A ${owner} can have at most ${limits.maxFiles} ${noun}s`);
      return;
    }

    const accepted: Item[] = [];
    for (const file of picked) {
      const problem = check(file);
      if (problem) {
        toast.error(problem);
        continue;
      }
      if (accepted.length >= room) {
        toast.error(
          `Only ${room} more ${room === 1 ? "file fits" : "files fit"} (max ${limits.maxFiles})`,
        );
        break;
      }
      accepted.push({
        key: crypto.randomUUID(),
        file,
        progress: 0,
        status: "queued",
      });
    }
    if (accepted.length === 0) return;
    commit([...itemsRef.current, ...accepted]);
    void drain();
  }

  function onDrop(event: DragEvent<HTMLLabelElement>) {
    event.preventDefault();
    setDragging(false);
    if (event.dataTransfer.files.length > 0) addFiles(event.dataTransfer.files);
  }

  function cancel(item: Item) {
    const controller = controllers.current.get(item.key);
    if (controller) controller.abort();
    else if (item.status === "queued" || item.status === "error") {
      commit(itemsRef.current.filter((it) => it.key !== item.key));
    }
  }

  function retry(item: Item) {
    patch(item.key, { status: "queued", progress: 0, error: undefined });
    void drain();
  }

  // Overall progress of the files still in the list (failed ones excluded).
  const counted = items.filter((it) => it.status !== "error");
  const totalBytes = counted.reduce((sum, it) => sum + it.file.size, 0);
  const doneBytes = counted.reduce(
    (sum, it) => sum + it.file.size * it.progress,
    0,
  );
  const overall = totalBytes > 0 ? doneBytes / totalBytes : 0;
  const remaining = items.filter((it) => ACTIVE.includes(it.status)).length;
  const full = fileCount >= limits.maxFiles;

  return (
    <div className="grid gap-3">
      <label
        htmlFor={`${ids}-input`}
        onDragOver={(e) => {
          e.preventDefault();
          if (!full) setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={full ? (e) => e.preventDefault() : onDrop}
        aria-disabled={full}
        className={cn(
          "group relative flex cursor-pointer flex-col items-center gap-2 rounded-xl border-2 border-dashed border-border bg-card/60 px-6 py-8 text-center transition-colors hover:border-primary/60 hover:bg-primary/5 focus-within:border-primary/60 sm:py-10",
          dragging && "border-primary bg-primary/10",
          full && "pointer-events-none opacity-60",
        )}
      >
        <span className="flex size-12 items-center justify-center rounded-full bg-primary/15 text-foreground transition-transform group-hover:-translate-y-0.5">
          {busy ? (
            <Spinner className="size-5" />
          ) : (
            <CloudUploadIcon className="size-5" />
          )}
        </span>
        <span className="text-sm font-medium text-foreground sm:text-base">
          {full
            ? `This ${owner} has the maximum of ${limits.maxFiles} ${noun}s`
            : dragging
              ? "Drop to upload"
              : "Drop files here or click to browse"}
        </span>
        <span className="max-w-lg text-xs text-muted-foreground">
          {typesLabel} · up to {limits.maxBytes / 1024 / 1024} MB each ·{" "}
          {limits.maxBatch} at a time · {fileCount}/{limits.maxFiles} used
        </span>
        <input
          ref={inputRef}
          id={`${ids}-input`}
          type="file"
          multiple
          accept={accept}
          disabled={full}
          className="sr-only"
          onChange={(e) => {
            if (e.target.files) addFiles(e.target.files);
            e.target.value = "";
          }}
        />
      </label>

      {items.length > 0 ? (
        <div
          className="rounded-xl border border-border bg-card p-3 sm:p-4"
          aria-live="polite"
        >
          <div className="mb-3 flex items-center justify-between gap-3 text-sm">
            <span className="flex items-center gap-2 font-medium text-foreground">
              {busy ? <Spinner /> : <CheckIcon className="size-4" />}
              {busy
                ? `Uploading · ${remaining} left`
                : items.some((it) => it.status === "error")
                  ? "Some files failed"
                  : "All files uploaded"}
            </span>
            <span className="text-muted-foreground tabular-nums">
              {Math.round(overall * 100)}%
            </span>
          </div>
          <ProgressLine
            value={overall}
            tone={busy ? "primary" : "done"}
            label="Total upload progress"
          />

          <ul className="mt-4 grid gap-3">
            {items.map((item) => (
              <li key={item.key} className="flex items-center gap-3">
                <FileIconTile name={item.file.name} className="size-10" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-3">
                    <p
                      className="truncate text-sm font-medium text-foreground"
                      title={item.file.name}
                    >
                      {item.file.name}
                    </p>
                    <span
                      className={cn(
                        "shrink-0 text-xs tabular-nums",
                        item.status === "error"
                          ? "text-destructive"
                          : "text-muted-foreground",
                      )}
                    >
                      {item.status === "queued" && "Waiting"}
                      {item.status === "uploading" &&
                        `${Math.round(item.progress * 100)}% · ${formatBytes(item.file.size)}`}
                      {item.status === "saving" && "Saving…"}
                      {item.status === "done" && "Done"}
                      {item.status === "error" && "Failed"}
                    </span>
                  </div>
                  <div className="mt-1.5">
                    <ProgressLine
                      value={item.status === "error" ? 1 : item.progress}
                      tone={
                        item.status === "error"
                          ? "error"
                          : item.status === "done"
                            ? "done"
                            : "primary"
                      }
                      label={`Upload progress of ${item.file.name}`}
                    />
                  </div>
                  {item.error ? (
                    <p className="mt-1 text-xs text-destructive">
                      {item.error}
                    </p>
                  ) : null}
                </div>
                <div className="flex shrink-0 items-center">
                  {item.status === "saving" ? (
                    <Spinner className="m-2.5" />
                  ) : item.status === "done" ? (
                    <CheckIcon className="m-2.5 size-4 text-emerald-600" />
                  ) : (
                    <>
                      {item.status === "error" ? (
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="size-9"
                          aria-label={`Retry ${item.file.name}`}
                          onClick={() => retry(item)}
                        >
                          <RotateCwIcon />
                        </Button>
                      ) : null}
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="size-9"
                        aria-label={
                          item.status === "uploading"
                            ? `Cancel upload of ${item.file.name}`
                            : `Remove ${item.file.name}`
                        }
                        onClick={() => cancel(item)}
                      >
                        <XIcon />
                      </Button>
                    </>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
