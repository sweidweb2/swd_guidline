"use client";

import { useEffect, useRef, useState } from "react";
import { ImageIcon, ImagePlusIcon, Trash2Icon } from "lucide-react";

import { FieldError } from "@/components/forms/field-error";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import {
  checkSourceImage,
  formatBytes,
  type ImageLimits,
} from "@/lib/inspiration-images/image-math";
import { optimizeImage } from "@/lib/inspiration-images/optimize";
import { COVER_THUMB_MAX_DIMENSION } from "@/lib/storage/cover-thumbs";
import { cn } from "@/lib/utils";

export type CoverState =
  | { kind: "none" }
  | { kind: "existing"; path: string; url: string | null }
  | {
      kind: "new";
      /** Optimized image to upload. */
      blob: Blob;
      /** Small copy for cards, saved next to the cover (none if already small). */
      thumb: Blob | null;
      mime: string;
      ext: "webp" | "jpg";
      previewUrl: string;
      fileName: string;
      originalSize: number;
      width: number;
      height: number;
    };

const ACCEPT = "image/jpeg,image/png,image/webp,image/avif";

/**
 * Cover image picker (pricings, researches): a file input with a small
 * preview under it. A picked image is checked (real bytes), then resized and
 * converted to WebP in the browser before anything is uploaded.
 */
export function CoverImageField({
  id,
  value,
  onChange,
  limits,
  disabled,
  onBusyChange,
}: {
  id: string;
  value: CoverState;
  onChange: (next: CoverState) => void;
  limits: ImageLimits & { sourceMaxBytes: number };
  disabled?: boolean;
  /** True while an image is being optimized (blocks submit). */
  onBusyChange?: (busy: boolean) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [optimizing, setOptimizing] = useState(false);

  // Free the local preview when it's replaced or the form unmounts.
  const previewUrl = value.kind === "new" ? value.previewUrl : null;
  useEffect(
    () => () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    },
    [previewUrl],
  );

  async function pick(file: File | undefined) {
    if (!file) return;
    setError(null);
    const head = new Uint8Array(await file.slice(0, 16).arrayBuffer());
    const check = checkSourceImage(file, head);
    if (!check.ok) {
      setError(check.message);
      return;
    }
    setOptimizing(true);
    onBusyChange?.(true);
    try {
      const optimized = await optimizeImage(file, limits, {
        thumbMaxDimension: COVER_THUMB_MAX_DIMENSION,
      });
      onChange({
        kind: "new",
        blob: optimized.blob,
        thumb: optimized.thumb?.blob ?? null,
        mime: optimized.mime,
        ext: optimized.ext,
        previewUrl: URL.createObjectURL(optimized.blob),
        fileName: file.name,
        originalSize: optimized.originalSize,
        width: optimized.width,
        height: optimized.height,
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : "This image could not be used");
    } finally {
      setOptimizing(false);
      onBusyChange?.(false);
    }
  }

  const chosenName =
    value.kind === "new"
      ? value.fileName
      : value.kind === "existing"
        ? "Current cover"
        : null;

  return (
    <div className="grid gap-2">
      <div
        className={cn(
          "flex min-h-10 items-center gap-3 rounded-md border border-input bg-background px-2 py-1.5 shadow-xs",
          error && "border-destructive/60",
        )}
      >
        <Button
          type="button"
          variant="secondary"
          size="sm"
          disabled={disabled || optimizing}
          onClick={() => input.current?.click()}
        >
          <ImagePlusIcon />
          {value.kind === "none" ? "Choose image" : "Replace"}
        </Button>
        <span
          className={cn(
            "min-w-0 flex-1 truncate text-sm",
            chosenName ? "text-foreground" : "text-muted-foreground",
          )}
        >
          {optimizing ? "Optimizing…" : (chosenName ?? "No image chosen")}
        </span>
        <input
          ref={input}
          id={id}
          type="file"
          accept={ACCEPT}
          className="sr-only"
          disabled={disabled || optimizing}
          aria-describedby={`${id}-hint`}
          onChange={(e) => {
            void pick(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
      </div>
      <p id={`${id}-hint`} className="text-xs text-muted-foreground">
        Optional · JPG, PNG, WebP or AVIF up to{" "}
        {limits.sourceMaxBytes / 1024 / 1024} MB. It&apos;s resized and
        converted to WebP before upload.
      </p>
      <FieldError message={error} />

      {optimizing ? (
        <div className="flex items-center gap-3 rounded-lg border bg-muted/40 p-2">
          <div className="flex h-16 w-24 items-center justify-center rounded-md bg-muted">
            <Spinner />
          </div>
          <span className="text-sm text-muted-foreground">
            Optimizing image…
          </span>
        </div>
      ) : value.kind !== "none" ? (
        <div className="flex items-center gap-3 rounded-lg border bg-muted/40 p-2">
          <div className="relative h-16 w-24 shrink-0 overflow-hidden rounded-md bg-muted">
            {value.kind === "new" || value.url ? (
              // eslint-disable-next-line @next/next/no-img-element -- local blob / signed URL preview
              <img
                src={value.kind === "new" ? value.previewUrl : value.url!}
                alt="Cover image preview"
                className="size-full object-cover"
              />
            ) : (
              <ImageIcon className="absolute inset-0 m-auto size-5 text-muted-foreground" />
            )}
          </div>
          <div className="min-w-0 flex-1 text-xs text-muted-foreground">
            {value.kind === "new" ? (
              <>
                <p className="truncate font-medium text-foreground">
                  {value.fileName}
                </p>
                <p className="mt-0.5 tabular-nums">
                  {formatBytes(value.originalSize)} →{" "}
                  {formatBytes(value.blob.size)} {value.ext.toUpperCase()} ·{" "}
                  {value.width}×{value.height}
                </p>
              </>
            ) : (
              <p className="font-medium text-foreground">Current cover</p>
            )}
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="size-8 shrink-0"
            disabled={disabled}
            aria-label="Remove cover image"
            onClick={() => {
              setError(null);
              onChange({ kind: "none" });
            }}
          >
            <Trash2Icon />
          </Button>
        </div>
      ) : null}
    </div>
  );
}
