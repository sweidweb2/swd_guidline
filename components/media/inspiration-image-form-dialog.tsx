"use client";

import { useEffect, useId, useRef, useState, useTransition } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { ImagePlusIcon, Loader2Icon, RefreshCwIcon, XIcon } from "lucide-react";
import { useRouter } from "nextjs-toploader/app";
import { Controller, useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";

import {
  createInspirationImages,
  createInspirationImageUpload,
  discardInspirationImageUpload,
  updateInspirationImage,
} from "@/actions/inspiration-images";
import { FieldError } from "@/components/forms/field-error";
import { CategoryCombobox } from "@/components/marketing/category-combobox";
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
import {
  IMAGE_ORIENTATION_LABELS,
  IMAGE_ORIENTATION_RATIOS,
  IMAGE_ORIENTATIONS,
  INSPIRATION_IMAGE_LIMITS,
  INSPIRATION_IMAGE_SOURCE_TYPES,
  type ImageOrientation,
} from "@/constants/inspiration-images";
import {
  checkSourceImage,
  suggestOrientation,
} from "@/lib/inspiration-images/image-math";
import { formatBytes } from "@/lib/format-bytes";
import {
  optimizeImage,
  type OptimizedImage,
} from "@/lib/inspiration-images/optimize";
import { readFileHead } from "@/lib/projects/image-file";
import { uploadWithProgress } from "@/lib/storage/upload-with-progress";
import { cn } from "@/lib/utils";
import type { InspirationImage } from "@/types/inspiration-image";
import {
  OTHER_CATEGORY_VALUE,
  resolveInspirationCategory,
} from "@/validations/inspiration";
import {
  inspirationImageFormSchema,
  type InspirationImageFormInput,
  type InspirationImageFormValues,
} from "@/validations/inspiration-image";

const ACCEPT = INSPIRATION_IMAGE_SOURCE_TYPES.join(",");

type Picked = {
  key: string;
  name: string;
  optimized: OptimizedImage;
  previewUrl: string;
  sourceType: string;
};

type Phase =
  | { kind: "idle" }
  | { kind: "uploading"; progress: number; index: number; total: number }
  | { kind: "saving" };

type Optimizing = { done: number; total: number } | null;

const MAX_BATCH = INSPIRATION_IMAGE_LIMITS.maxPerBatch;

/** The orientation most of the picked images have (ties: first seen). */
function majorityOrientation(picked: Picked[]): ImageOrientation | null {
  const counts = new Map<ImageOrientation, number>();
  for (const p of picked) {
    const o = suggestOrientation(p.optimized.width, p.optimized.height);
    counts.set(o, (counts.get(o) ?? 0) + 1);
  }
  let best: ImageOrientation | null = null;
  for (const [o, n] of counts) if (!best || n > counts.get(best)!) best = o;
  return best;
}

function defaultsOf(image?: InspirationImage): InspirationImageFormInput {
  return {
    categoryKey: image?.category ?? "",
    customCategory: "",
    // Create: chosen from the picked image's shape (still required).
    orientation: image?.orientation ?? ("" as ImageOrientation),
  };
}

function typeLabel(mime: string) {
  return mime.replace("image/", "").replace("jpeg", "jpg").toUpperCase();
}

/**
 * Create or edit inspirational images. Adding takes several images at once
 * (up to MAX_BATCH): each is checked, then optimized in the browser (resized
 * + WebP) and uploaded straight to Storage with progress; the rows are saved
 * last in one go, all with the same category and orientation. Editing works
 * on one image.
 */
export function InspirationImageFormDialog({
  open,
  onOpenChange,
  categories,
  image,
  remaining = INSPIRATION_IMAGE_LIMITS.maxImages,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  categories: string[];
  /** Set to edit this image; leave out to add images. */
  image?: InspirationImage;
  /** Images that still fit on the page (500 minus the current count). */
  remaining?: number;
}) {
  const editing = Boolean(image);
  const maxPick = editing ? 1 : Math.max(0, Math.min(MAX_BATCH, remaining));
  const ids = useId();
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [phase, setPhase] = useState<Phase>({ kind: "idle" });
  const [picked, setPicked] = useState<Picked[]>([]);
  const [optimizing, setOptimizing] = useState<Optimizing>(null);
  const [imageError, setImageError] = useState<string | null>(null);
  /** Files that couldn't be used, with why. */
  const [skipped, setSkipped] = useState<{ name: string; message: string }[]>(
    [],
  );
  const [dragging, setDragging] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  // Once the user picks an orientation, a new image no longer overrides it.
  const [orientationTouched, setOrientationTouched] = useState(false);
  const busy = pending || optimizing !== null;

  const {
    register,
    control,
    handleSubmit,
    reset,
    setValue,
    formState: { errors },
  } = useForm<InspirationImageFormInput, unknown, InspirationImageFormValues>({
    resolver: zodResolver(inspirationImageFormSchema),
    mode: "onBlur",
    reValidateMode: "onChange",
    defaultValues: defaultsOf(image),
  });
  const categoryKey = useWatch({ control, name: "categoryKey" });
  const orientation = useWatch({ control, name: "orientation" });

  // Local preview URLs (a stable set), freed when the dialog unmounts.
  const [urls] = useState(() => new Set<string>());
  useEffect(
    () => () => {
      for (const url of urls) URL.revokeObjectURL(url);
      urls.clear();
    },
    [urls],
  );

  function revoke(list: Picked[]) {
    for (const p of list) {
      URL.revokeObjectURL(p.previewUrl);
      urls.delete(p.previewUrl);
    }
  }

  function resetAll() {
    reset(defaultsOf(image));
    revoke(picked);
    setPicked([]);
    setImageError(null);
    setSkipped([]);
    setPhase({ kind: "idle" });
    setOrientationTouched(false);
  }

  function removePicked(key: string) {
    const gone = picked.find((p) => p.key === key);
    if (gone) revoke([gone]);
    const next = picked.filter((p) => p.key !== key);
    setPicked(next);
    if (!orientationTouched) {
      const o = majorityOrientation(next);
      if (o) setValue("orientation", o, { shouldValidate: true });
    }
  }

  /** Checks and optimizes picked files one by one, then adds them. */
  async function pickFiles(list: FileList | File[] | null | undefined) {
    const files = Array.from(list ?? []);
    if (files.length === 0 || busy) return;

    // Editing replaces the one image; adding appends up to the room left.
    const room = editing ? 1 : maxPick - picked.length;
    if (room <= 0) {
      setImageError(
        remaining <= picked.length
          ? "The page is full (500 images)"
          : `Add at most ${MAX_BATCH} images at a time`,
      );
      return;
    }
    const take = files.slice(0, room);
    const problems: { name: string; message: string }[] = files
      .slice(room)
      .map((f) => ({
        name: f.name,
        message:
          remaining < MAX_BATCH && picked.length + room >= remaining
            ? "the page is full"
            : `over the ${MAX_BATCH}-image limit`,
      }));

    setImageError(null);
    setOptimizing({ done: 0, total: take.length });
    const added: Picked[] = [];
    for (const [i, file] of take.entries()) {
      try {
        const check = checkSourceImage(file, await readFileHead(file));
        if (!check.ok) throw new Error(check.message);
        const optimized = await optimizeImage(file);
        const previewUrl = URL.createObjectURL(optimized.blob);
        urls.add(previewUrl);
        added.push({
          key: `${Date.now()}-${i}-${file.name}`,
          name: file.name,
          optimized,
          previewUrl,
          sourceType: file.type,
        });
      } catch (error) {
        problems.push({
          name: file.name,
          message: error instanceof Error ? error.message : "could not be read",
        });
      }
      setOptimizing({ done: i + 1, total: take.length });
    }
    setOptimizing(null);
    setSkipped(problems);

    if (added.length === 0) {
      if (take.length === 1 && problems[0]) setImageError(problems[0].message);
      return;
    }
    if (editing) revoke(picked);
    const next = editing ? added : [...picked, ...added];
    setPicked(next);
    if (!orientationTouched) {
      const o = majorityOrientation(next);
      if (o) setValue("orientation", o, { shouldValidate: true });
    }
  }

  function onSubmit(values: InspirationImageFormValues) {
    if (picked.length === 0 && !image) {
      setImageError("Choose at least one image");
      return;
    }
    const category = resolveInspirationCategory(
      values.categoryKey,
      values.customCategory,
    );

    startTransition(async () => {
      // Upload every picked image (one at a time, one progress bar).
      const uploaded: string[] = [];
      const discardAll = () =>
        Promise.all(uploaded.map((p) => discardInspirationImageUpload(p)));
      const total = picked.length;
      for (const [index, item] of picked.entries()) {
        setPhase({ kind: "uploading", progress: index / total, index, total });
        const upload = await createInspirationImageUpload(item.optimized.ext);
        if (upload.status !== "success") {
          await discardAll();
          setPhase({ kind: "idle" });
          toast.error(upload.message);
          return;
        }
        try {
          await uploadWithProgress({
            signedUrl: upload.signedUrl,
            file: item.optimized.blob,
            cacheControl: "31536000",
            onProgress: (p) =>
              setPhase({
                kind: "uploading",
                progress: (index + p) / total,
                index,
                total,
              }),
          });
        } catch (error) {
          await discardAll();
          setPhase({ kind: "idle" });
          toast.error(
            error instanceof Error
              ? `${item.name}: ${error.message}`
              : "Image upload failed",
          );
          return;
        }
        uploaded.push(upload.path);
      }

      setPhase({ kind: "saving" });
      const result = image
        ? await updateInspirationImage(image.id, {
            category,
            orientation: values.orientation,
            imagePath: uploaded[0] ?? image.imagePath,
          })
        : await createInspirationImages({
            category,
            orientation: values.orientation,
            imagePaths: uploaded,
          });

      if (result.status !== "success") {
        await discardAll();
        setPhase({ kind: "idle" });
        toast.error(result.message);
        return;
      }

      toast.success(
        editing
          ? "Image updated"
          : total === 1
            ? "Image added"
            : `${total} images added`,
      );
      onOpenChange(false);
      resetAll();
      router.refresh();
    });
  }

  const first = picked[0];
  const shownUrl = first?.previewUrl ?? image?.imageUrl ?? null;
  const ratio = orientation
    ? IMAGE_ORIENTATION_RATIOS[orientation as ImageOrientation]
    : first
      ? first.optimized.width / first.optimized.height
      : 4 / 3;
  const totalBefore = picked.reduce((n, p) => n + p.optimized.originalSize, 0);
  const totalAfter = picked.reduce((n, p) => n + p.optimized.blob.size, 0);
  const canAddMore = !editing && picked.length < maxPick;
  const dropProps = {
    onDragOver: (e: React.DragEvent) => {
      e.preventDefault();
      setDragging(true);
    },
    onDragLeave: () => setDragging(false),
    onDrop: (e: React.DragEvent) => {
      e.preventDefault();
      setDragging(false);
      void pickFiles(e.dataTransfer.files);
    },
  };
  const progress =
    phase.kind === "uploading"
      ? Math.round(phase.progress * 100)
      : phase.kind === "saving"
        ? 100
        : null;

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (busy) return;
        onOpenChange(next);
        if (!next) resetAll();
      }}
    >
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{editing ? "Edit image" : "Add images"}</DialogTitle>
          <DialogDescription>
            {editing
              ? "JPG, PNG, WebP or AVIF up to 25 MB. It is resized to at most 2560px and converted to high-quality WebP before upload."
              : `Pick up to ${MAX_BATCH} images (JPG, PNG, WebP or AVIF, 25 MB each). They all get the category and orientation you choose, and are resized and converted to WebP before upload.`}
          </DialogDescription>
        </DialogHeader>

        <form
          className="grid gap-5"
          onSubmit={handleSubmit(onSubmit)}
          noValidate
        >
          {/* Image */}
          <div className="grid gap-2">
            <Label htmlFor={`${ids}-image`}>
              {editing ? "Image" : "Images"}
              <span aria-hidden className="text-destructive">
                *
              </span>
              {!editing && picked.length > 0 ? (
                <span className="ml-auto text-xs font-normal text-muted-foreground tabular-nums">
                  {picked.length} / {maxPick}
                </span>
              ) : null}
            </Label>
            {!editing && picked.length > 0 ? (
              <ul
                {...dropProps}
                aria-label="Picked images"
                className={cn(
                  "grid grid-cols-3 gap-2 rounded-lg sm:grid-cols-4",
                  dragging &&
                    "ring-2 ring-primary ring-offset-2 ring-offset-background",
                )}
              >
                {picked.map((item, i) => (
                  <li
                    key={item.key}
                    className="group relative overflow-hidden rounded-md border bg-muted"
                    style={{ aspectRatio: ratio }}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element -- local blob preview */}
                    <img
                      src={item.previewUrl}
                      alt={`Picked image ${i + 1}: ${item.name}`}
                      className="size-full object-cover"
                    />
                    <button
                      type="button"
                      aria-label={`Remove ${item.name}`}
                      title="Remove"
                      disabled={busy}
                      onClick={() => removePicked(item.key)}
                      className="absolute top-1 right-1 flex size-7 items-center justify-center rounded-full bg-background/90 text-foreground shadow-sm transition-opacity hover:bg-background focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none disabled:opacity-50 sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100"
                    >
                      <XIcon className="size-3.5" />
                    </button>
                  </li>
                ))}
                {canAddMore ? (
                  <li style={{ aspectRatio: ratio }}>
                    <label
                      htmlFor={`${ids}-image`}
                      className="flex size-full cursor-pointer flex-col items-center justify-center gap-1 rounded-md border-2 border-dashed border-border text-xs text-muted-foreground transition-colors hover:border-primary/60 hover:bg-primary/[0.04] has-[:focus-visible]:ring-3"
                    >
                      {optimizing ? (
                        <Loader2Icon className="size-4 animate-spin text-primary" />
                      ) : (
                        <ImagePlusIcon className="size-4 text-primary" />
                      )}
                      {optimizing
                        ? `${optimizing.done}/${optimizing.total}`
                        : "Add more"}
                    </label>
                  </li>
                ) : null}
              </ul>
            ) : shownUrl ? (
              <div
                className="relative mx-auto w-full max-w-md overflow-hidden rounded-lg border bg-muted"
                style={{ aspectRatio: ratio }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element -- local blob / existing preview */}
                <img
                  src={shownUrl}
                  alt="Selected image preview"
                  className="size-full object-cover"
                />
                {optimizing ? (
                  <OptimizingOverlay progress={optimizing} />
                ) : null}
                <div className="absolute right-2 bottom-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    disabled={busy}
                    onClick={() => fileInput.current?.click()}
                  >
                    <RefreshCwIcon />
                    Replace
                  </Button>
                </div>
              </div>
            ) : (
              <label
                htmlFor={`${ids}-image`}
                {...dropProps}
                className={cn(
                  "relative flex aspect-[16/9] cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed border-border bg-muted/40 px-4 text-center text-sm text-muted-foreground transition-colors hover:border-primary/60 hover:bg-primary/[0.04] has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-ring/50",
                  dragging && "border-primary bg-primary/[0.06]",
                  imageError && "border-destructive/60",
                )}
              >
                {optimizing ? (
                  <OptimizingOverlay progress={optimizing} />
                ) : (
                  <>
                    <ImagePlusIcon className="size-6 text-primary" />
                    <span>
                      <span className="font-medium text-foreground">
                        Click to upload
                      </span>{" "}
                      or drag {editing ? "an image" : "images"} here
                    </span>
                    {!editing ? (
                      <span className="text-xs">Up to {maxPick} at once</span>
                    ) : null}
                  </>
                )}
              </label>
            )}
            <input
              ref={fileInput}
              id={`${ids}-image`}
              type="file"
              accept={ACCEPT}
              multiple={!editing}
              className="sr-only"
              disabled={busy || (!editing && !canAddMore)}
              aria-invalid={Boolean(imageError)}
              onChange={(e) => {
                void pickFiles(e.target.files);
                e.target.value = "";
              }}
            />
            {picked.length === 1 ? (
              <p className="text-xs text-muted-foreground tabular-nums">
                {first.optimized.keptOriginal
                  ? `Already optimized: ${first.optimized.width}×${first.optimized.height} WebP · ${formatBytes(first.optimized.blob.size)}`
                  : `${typeLabel(first.sourceType)} ${formatBytes(first.optimized.originalSize)} → ${first.optimized.width}×${first.optimized.height} ${typeLabel(first.optimized.mime)} · ${formatBytes(first.optimized.blob.size)}`}
              </p>
            ) : picked.length > 1 ? (
              <p className="text-xs text-muted-foreground tabular-nums">
                {picked.length} images · {formatBytes(totalBefore)} →{" "}
                {formatBytes(totalAfter)} WebP · same category and orientation
                for all
              </p>
            ) : null}
            {skipped.length > 0 ? (
              <div
                role="status"
                className="rounded-md border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-foreground"
              >
                <p className="font-medium">
                  {skipped.length === 1
                    ? "1 file was skipped"
                    : `${skipped.length} files were skipped`}
                </p>
                <ul className="mt-1 list-disc space-y-0.5 pl-4 text-muted-foreground">
                  {skipped.slice(0, 5).map((s, i) => (
                    <li key={`${s.name}-${i}`} className="break-words">
                      {s.name}: {s.message}
                    </li>
                  ))}
                  {skipped.length > 5 ? (
                    <li>and {skipped.length - 5} more</li>
                  ) : null}
                </ul>
              </div>
            ) : null}
            <FieldError message={imageError} />
          </div>

          {/* Orientation */}
          <div className="grid gap-2">
            <Label id={`${ids}-orientation`}>
              Orientation
              <span aria-hidden className="text-destructive">
                *
              </span>
            </Label>
            <Controller
              control={control}
              name="orientation"
              render={({ field }) => (
                <div
                  role="radiogroup"
                  aria-labelledby={`${ids}-orientation`}
                  aria-invalid={Boolean(errors.orientation)}
                  className="grid grid-cols-3 gap-2"
                >
                  {IMAGE_ORIENTATIONS.map((option) => {
                    const checked = field.value === option;
                    return (
                      <button
                        key={option}
                        type="button"
                        role="radio"
                        aria-checked={checked}
                        disabled={pending}
                        onClick={() => {
                          setOrientationTouched(true);
                          field.onChange(option);
                        }}
                        className={cn(
                          "flex min-h-11 flex-col items-center justify-center gap-1.5 rounded-lg border px-2 py-2.5 text-sm transition-colors focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none disabled:opacity-50",
                          checked
                            ? "border-primary bg-primary/10 font-medium text-foreground"
                            : "border-border text-muted-foreground hover:bg-muted",
                        )}
                      >
                        <span
                          aria-hidden
                          className={cn(
                            "block h-6 rounded-[3px] border-2",
                            checked ? "border-primary" : "border-current",
                          )}
                          style={{
                            aspectRatio: IMAGE_ORIENTATION_RATIOS[option],
                          }}
                        />
                        {IMAGE_ORIENTATION_LABELS[option]}
                      </button>
                    );
                  })}
                </div>
              )}
            />
            <FieldError message={errors.orientation?.message} />
          </div>

          {/* Category */}
          <div className="grid gap-2">
            <Label htmlFor={`${ids}-category`}>
              Category
              <span aria-hidden className="text-destructive">
                *
              </span>
            </Label>
            <Controller
              control={control}
              name="categoryKey"
              render={({ field }) => (
                <CategoryCombobox
                  id={`${ids}-category`}
                  categories={categories}
                  value={field.value}
                  onChange={field.onChange}
                  disabled={pending}
                  invalid={Boolean(errors.categoryKey)}
                />
              )}
            />
            <FieldError message={errors.categoryKey?.message} />
          </div>

          {categoryKey === OTHER_CATEGORY_VALUE ? (
            <div className="grid gap-2">
              <Label htmlFor={`${ids}-custom-category`}>New category</Label>
              <Input
                id={`${ids}-custom-category`}
                placeholder="e.g. Landing pages"
                autoComplete="off"
                maxLength={80}
                disabled={pending}
                aria-invalid={Boolean(errors.customCategory)}
                {...register("customCategory")}
              />
              <FieldError message={errors.customCategory?.message} />
            </div>
          ) : null}

          {progress !== null ? (
            <div className="grid gap-1.5" aria-live="polite">
              <div
                role="progressbar"
                aria-label="Upload progress"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={progress}
                className="h-1.5 overflow-hidden rounded-full bg-muted"
              >
                <div
                  className="h-full rounded-full bg-primary transition-[width] duration-200 ease-out"
                  style={{ width: `${progress}%` }}
                />
              </div>
              <p className="flex items-center gap-1.5 text-xs text-muted-foreground tabular-nums">
                <Loader2Icon className="size-3.5 animate-spin" aria-hidden />
                {phase.kind !== "uploading"
                  ? picked.length > 1
                    ? `Saving ${picked.length} images…`
                    : "Saving…"
                  : phase.total > 1
                    ? `Uploading ${phase.index + 1} of ${phase.total}… ${progress}%`
                    : `Uploading… ${progress}%`}
              </p>
            </div>
          ) : null}

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                onOpenChange(false);
                resetAll();
              }}
              disabled={busy}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              loading={pending}
              disabled={optimizing !== null}
            >
              {phase.kind === "uploading"
                ? "Uploading…"
                : phase.kind === "saving"
                  ? "Saving…"
                  : editing
                    ? "Save changes"
                    : picked.length > 1
                      ? `Add ${picked.length} images`
                      : "Add image"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function OptimizingOverlay({
  progress,
}: {
  progress: { done: number; total: number };
}) {
  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-background/80 text-sm text-muted-foreground backdrop-blur-sm">
      <Loader2Icon className="size-5 animate-spin text-primary" aria-hidden />
      {progress.total > 1
        ? `Optimizing ${Math.min(progress.done + 1, progress.total)} of ${progress.total}…`
        : "Optimizing image…"}
    </div>
  );
}
