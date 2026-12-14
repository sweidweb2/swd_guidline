"use client";

import { useEffect, useId, useRef, useState, useTransition } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { ImagePlusIcon, Loader2Icon, RefreshCwIcon } from "lucide-react";
import { useRouter } from "nextjs-toploader/app";
import { Controller, useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";

import {
  createInspirationImage,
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
  INSPIRATION_IMAGE_SOURCE_TYPES,
  type ImageOrientation,
} from "@/constants/inspiration-images";
import {
  checkSourceImage,
  formatBytes,
  suggestOrientation,
} from "@/lib/inspiration-images/image-math";
import {
  optimizeImage,
  type OptimizedImage,
} from "@/lib/inspiration-images/optimize";
import { uploadWithProgress } from "@/lib/inspiration-images/upload";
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
  optimized: OptimizedImage;
  previewUrl: string;
  sourceType: string;
};

type Phase =
  | { kind: "idle" }
  | { kind: "uploading"; progress: number }
  | { kind: "saving" };

function defaultsOf(image?: InspirationImage): InspirationImageFormInput {
  return {
    categoryKey: image?.category ?? "",
    customCategory: "",
    // Create: chosen from the picked image's shape (still required).
    orientation: image?.orientation ?? ("" as ImageOrientation),
  };
}

async function readHead(file: File) {
  return new Uint8Array(await file.slice(0, 16).arrayBuffer());
}

function typeLabel(mime: string) {
  return mime.replace("image/", "").replace("jpeg", "jpg").toUpperCase();
}

/**
 * Create or edit an inspirational image. A picked file is checked, then
 * optimized in the browser (resized + WebP) before it is uploaded straight
 * to Storage with progress; the row is saved last.
 */
export function InspirationImageFormDialog({
  open,
  onOpenChange,
  categories,
  image,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  categories: string[];
  /** Set to edit this image; leave out to create one. */
  image?: InspirationImage;
}) {
  const editing = Boolean(image);
  const ids = useId();
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [phase, setPhase] = useState<Phase>({ kind: "idle" });
  const [picked, setPicked] = useState<Picked | null>(null);
  const [optimizing, setOptimizing] = useState(false);
  const [imageError, setImageError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  // Once the user picks an orientation, a new image no longer overrides it.
  const [orientationTouched, setOrientationTouched] = useState(false);
  const busy = pending || optimizing;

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

  // Free the local preview when it's replaced or the dialog unmounts.
  const previewUrl = picked?.previewUrl ?? null;
  useEffect(
    () => () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    },
    [previewUrl],
  );

  function resetAll() {
    reset(defaultsOf(image));
    setPicked(null);
    setImageError(null);
    setPhase({ kind: "idle" });
    setOrientationTouched(false);
  }

  async function pickFile(file: File | undefined) {
    if (!file || busy) return;
    const check = checkSourceImage(file, await readHead(file));
    if (!check.ok) {
      setImageError(check.message);
      return;
    }
    setImageError(null);
    setOptimizing(true);
    try {
      const optimized = await optimizeImage(file);
      setPicked({
        optimized,
        previewUrl: URL.createObjectURL(optimized.blob),
        sourceType: file.type,
      });
      if (!orientationTouched) {
        setValue(
          "orientation",
          suggestOrientation(optimized.width, optimized.height),
          { shouldValidate: true },
        );
      }
    } catch (error) {
      setImageError(
        error instanceof Error ? error.message : "This image could not be read",
      );
    } finally {
      setOptimizing(false);
    }
  }

  function onSubmit(values: InspirationImageFormValues) {
    if (!picked && !image) {
      setImageError("Choose an image");
      return;
    }
    const category = resolveInspirationCategory(
      values.categoryKey,
      values.customCategory,
    );

    startTransition(async () => {
      let imagePath = image?.imagePath ?? "";
      let uploaded: string | null = null;

      if (picked) {
        setPhase({ kind: "uploading", progress: 0 });
        const upload = await createInspirationImageUpload(picked.optimized.ext);
        if (upload.status !== "success") {
          setPhase({ kind: "idle" });
          toast.error(upload.message);
          return;
        }
        try {
          await uploadWithProgress({
            signedUrl: upload.signedUrl,
            file: picked.optimized.blob,
            onProgress: (progress) => setPhase({ kind: "uploading", progress }),
          });
        } catch (error) {
          setPhase({ kind: "idle" });
          toast.error(
            error instanceof Error ? error.message : "Image upload failed",
          );
          return;
        }
        imagePath = uploaded = upload.path;
      }

      setPhase({ kind: "saving" });
      const payload = {
        category,
        orientation: values.orientation,
        imagePath,
      };
      const result = image
        ? await updateInspirationImage(image.id, payload)
        : await createInspirationImage(payload);

      if (result.status !== "success") {
        if (uploaded) await discardInspirationImageUpload(uploaded);
        setPhase({ kind: "idle" });
        toast.error(result.message);
        return;
      }

      toast.success(editing ? "Image updated" : "Image added");
      onOpenChange(false);
      resetAll();
      router.refresh();
    });
  }

  const shownUrl = picked?.previewUrl ?? image?.imageUrl ?? null;
  const ratio = orientation
    ? IMAGE_ORIENTATION_RATIOS[orientation as ImageOrientation]
    : picked
      ? picked.optimized.width / picked.optimized.height
      : 4 / 3;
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
          <DialogTitle>{editing ? "Edit image" : "Add image"}</DialogTitle>
          <DialogDescription>
            JPG, PNG, WebP or AVIF up to 25 MB. It is resized to at most 2560px
            and converted to high-quality WebP before upload.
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
              Image
              <span aria-hidden className="text-destructive">
                *
              </span>
            </Label>
            {shownUrl ? (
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
                {optimizing ? <OptimizingOverlay /> : null}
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
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragging(true);
                }}
                onDragLeave={() => setDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragging(false);
                  void pickFile(e.dataTransfer.files[0]);
                }}
                className={cn(
                  "relative flex aspect-[16/9] cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed border-border bg-muted/40 px-4 text-center text-sm text-muted-foreground transition-colors hover:border-primary/60 hover:bg-primary/[0.04] has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-ring/50",
                  dragging && "border-primary bg-primary/[0.06]",
                  imageError && "border-destructive/60",
                )}
              >
                {optimizing ? (
                  <OptimizingOverlay />
                ) : (
                  <>
                    <ImagePlusIcon className="size-6 text-primary" />
                    <span>
                      <span className="font-medium text-foreground">
                        Click to upload
                      </span>{" "}
                      or drag an image here
                    </span>
                  </>
                )}
              </label>
            )}
            <input
              ref={fileInput}
              id={`${ids}-image`}
              type="file"
              accept={ACCEPT}
              className="sr-only"
              disabled={busy}
              aria-invalid={Boolean(imageError)}
              onChange={(e) => {
                void pickFile(e.target.files?.[0]);
                e.target.value = "";
              }}
            />
            {picked ? (
              <p className="text-xs text-muted-foreground tabular-nums">
                {picked.optimized.keptOriginal
                  ? `Already optimized: ${picked.optimized.width}×${picked.optimized.height} WebP · ${formatBytes(picked.optimized.blob.size)}`
                  : `${typeLabel(picked.sourceType)} ${formatBytes(picked.optimized.originalSize)} → ${picked.optimized.width}×${picked.optimized.height} ${typeLabel(picked.optimized.mime)} · ${formatBytes(picked.optimized.blob.size)}`}
              </p>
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
                {phase.kind === "saving"
                  ? "Saving…"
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
            <Button type="submit" loading={pending} disabled={optimizing}>
              {phase.kind === "uploading"
                ? "Uploading…"
                : phase.kind === "saving"
                  ? "Saving…"
                  : editing
                    ? "Save changes"
                    : "Add image"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function OptimizingOverlay() {
  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-background/80 text-sm text-muted-foreground backdrop-blur-sm">
      <Loader2Icon className="size-5 animate-spin text-primary" aria-hidden />
      Optimizing image…
    </div>
  );
}
