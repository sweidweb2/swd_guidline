"use client";

import { useEffect, useId, useRef, useState, useTransition } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { GlobeIcon, ImagePlusIcon, Trash2Icon } from "lucide-react";
import { useRouter } from "nextjs-toploader/app";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import {
  createProject,
  createProjectImageUpload,
  discardProjectImage,
  updateProject,
} from "@/actions/projects";
import { FieldError } from "@/components/forms/field-error";
import { CharCount } from "@/components/forms/watched";
import { GithubMark } from "@/components/portfolio/project-card";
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
import { Textarea } from "@/components/ui/textarea";
import {
  PROJECT_IMAGE_TYPES,
  PROJECT_IMAGES_BUCKET,
  PROJECT_LIMITS,
} from "@/constants/projects";
import { checkImageFile } from "@/lib/projects/image-file";
import { createPublicClient } from "@/lib/supabase/public-browser";
import { cn } from "@/lib/utils";
import type { Project } from "@/types/project";
import {
  projectFormSchema,
  type ProjectFormInput,
  type ProjectFormValues,
} from "@/validations/project";

type ImageState =
  | { kind: "none" }
  | { kind: "existing"; path: string; url: string }
  | { kind: "new"; file: File; previewUrl: string; ext: string };

const ACCEPT = Object.keys(PROJECT_IMAGE_TYPES).join(",");

function defaultsOf(project: Project | undefined, last: number) {
  return {
    order: project?.order ?? last,
    name: project?.name ?? "",
    description: project?.description ?? "",
    githubUrl: project?.githubUrl ?? "",
    websiteUrl: project?.websiteUrl ?? "",
  } satisfies ProjectFormInput;
}

function imageOf(project?: Project): ImageState {
  return project?.imagePath && project.imageUrl
    ? { kind: "existing", path: project.imagePath, url: project.imageUrl }
    : { kind: "none" };
}

async function readHead(file: File) {
  return new Uint8Array(await file.slice(0, 16).arrayBuffer());
}

/** Create or edit a project. The image goes to Supabase Storage first. */
export function ProjectFormDialog({
  open,
  onOpenChange,
  project,
  projectCount,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** How many projects exist now (sets the default / last position). */
  projectCount: number;
  /** Set to edit this project; leave out to create one. */
  project?: Project;
}) {
  const editing = Boolean(project);
  // A new project can go anywhere up to one past the end.
  const lastPosition = Math.max(1, editing ? projectCount : projectCount + 1);
  const ids = useId();
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [image, setImage] = useState<ImageState>(() => imageOf(project));
  const [imageError, setImageError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);

  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ProjectFormInput, unknown, ProjectFormValues>({
    resolver: zodResolver(projectFormSchema),
    mode: "onBlur",
    reValidateMode: "onChange",
    defaultValues: defaultsOf(project, lastPosition),
  });

  // Free the local preview when it's replaced or the dialog unmounts.
  const previewUrl = image.kind === "new" ? image.previewUrl : null;
  useEffect(
    () => () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    },
    [previewUrl],
  );

  function resetAll() {
    reset(defaultsOf(project, lastPosition));
    setImage(imageOf(project));
    setImageError(null);
  }

  async function pickFile(file: File | undefined) {
    if (!file) return;
    const check = checkImageFile(file, await readHead(file));
    if (!check.ok) {
      setImageError(check.message);
      return;
    }
    setImageError(null);
    setImage({
      kind: "new",
      file,
      previewUrl: URL.createObjectURL(file),
      ext: check.ext,
    });
  }

  function onSubmit(values: ProjectFormValues) {
    startTransition(async () => {
      let imagePath: string | null =
        image.kind === "existing" ? image.path : null;
      let uploaded: string | null = null;

      if (image.kind === "new") {
        // Re-check right before upload (the bucket checks size/type too).
        const check = checkImageFile(image.file, await readHead(image.file));
        if (!check.ok) {
          setImageError(check.message);
          return;
        }
        const upload = await createProjectImageUpload(check.ext);
        if (upload.status !== "success") {
          toast.error(upload.message);
          return;
        }
        const { path } = upload;
        const { error } = await createPublicClient()
          .storage.from(PROJECT_IMAGES_BUCKET)
          .uploadToSignedUrl(path, upload.token, image.file, {
            contentType: check.mime,
            cacheControl: "31536000",
          });
        if (error) {
          toast.error(`Image upload failed: ${error.message}`);
          return;
        }
        imagePath = uploaded = path;
      }

      const payload = { ...values, imagePath };
      const result = project
        ? await updateProject(project.id, payload)
        : await createProject(payload);

      if (result.status !== "success") {
        if (uploaded) await discardProjectImage(uploaded);
        toast.error(result.message);
        return;
      }

      toast.success(editing ? "Project updated" : "Project created");
      onOpenChange(false);
      if (!editing) resetAll();
      router.refresh();
    });
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (pending) return;
        onOpenChange(next);
        if (!next) resetAll();
      }}
    >
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>
            {editing ? "Edit project" : "Create project"}
          </DialogTitle>
          <DialogDescription>
            Only the name is required. Images: JPG, PNG, WebP or AVIF, up to 5
            MB.
          </DialogDescription>
        </DialogHeader>

        <form
          className="grid gap-4"
          onSubmit={handleSubmit(onSubmit)}
          noValidate
        >
          <div className="grid gap-2">
            <Label htmlFor={`${ids}-image`}>Image</Label>
            {image.kind === "none" ? (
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
                  "flex aspect-[16/7] cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed border-border bg-muted/40 px-4 text-center text-sm text-muted-foreground transition-colors hover:border-primary/60 hover:bg-primary/[0.04] has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-ring/50",
                  dragging && "border-primary bg-primary/[0.06]",
                  imageError && "border-destructive/60",
                )}
              >
                <ImagePlusIcon className="size-6 text-primary" />
                <span>
                  <span className="font-medium text-foreground">
                    Click to upload
                  </span>{" "}
                  or drag an image here
                </span>
              </label>
            ) : (
              <div className="relative aspect-[16/9] overflow-hidden rounded-lg border bg-muted">
                {/* eslint-disable-next-line @next/next/no-img-element -- local blob preview */}
                <img
                  src={image.kind === "new" ? image.previewUrl : image.url}
                  alt="Project image preview"
                  className="size-full object-cover"
                />
                <div className="absolute right-2 bottom-2 flex gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    disabled={pending}
                    onClick={() => fileInput.current?.click()}
                  >
                    Replace
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    disabled={pending}
                    aria-label="Remove image"
                    onClick={() => setImage({ kind: "none" })}
                  >
                    <Trash2Icon />
                  </Button>
                </div>
              </div>
            )}
            <input
              ref={fileInput}
              id={`${ids}-image`}
              type="file"
              accept={ACCEPT}
              className="sr-only"
              disabled={pending}
              onChange={(e) => {
                void pickFile(e.target.files?.[0]);
                e.target.value = "";
              }}
            />
            <FieldError message={imageError} />
          </div>

          <Field
            id={`${ids}-name`}
            label="Name"
            required
            error={errors.name?.message}
          >
            <Input
              id={`${ids}-name`}
              autoComplete="off"
              maxLength={PROJECT_LIMITS.nameMax}
              placeholder="e.g. Sweid Web"
              aria-invalid={Boolean(errors.name)}
              disabled={pending}
              {...register("name")}
            />
          </Field>

          <Field
            id={`${ids}-order`}
            label="Display order"
            required
            hint={`1 = first · ${lastPosition} = last`}
            error={errors.order?.message}
          >
            <Input
              id={`${ids}-order`}
              type="number"
              inputMode="numeric"
              min={1}
              max={lastPosition}
              step={1}
              className="sm:max-w-40"
              aria-invalid={Boolean(errors.order)}
              aria-describedby={`${ids}-order-help`}
              disabled={pending}
              {...register("order")}
            />
            <p
              id={`${ids}-order-help`}
              className="text-xs text-muted-foreground"
            >
              Other projects shift to make room.
            </p>
          </Field>

          <Field
            id={`${ids}-description`}
            label="Description"
            hint={
              <CharCount
                control={control}
                name="description"
                max={PROJECT_LIMITS.descriptionMax}
              />
            }
            error={errors.description?.message}
          >
            <Textarea
              id={`${ids}-description`}
              rows={3}
              maxLength={PROJECT_LIMITS.descriptionMax}
              placeholder="What it is and what you built (optional)"
              aria-invalid={Boolean(errors.description)}
              disabled={pending}
              {...register("description")}
            />
          </Field>

          <Field
            id={`${ids}-website`}
            label="Website link"
            error={errors.websiteUrl?.message}
          >
            <IconInput icon={<GlobeIcon className="size-4" />}>
              <Input
                id={`${ids}-website`}
                type="url"
                inputMode="url"
                autoComplete="off"
                maxLength={PROJECT_LIMITS.websiteUrlMax}
                placeholder="example.com (optional)"
                aria-invalid={Boolean(errors.websiteUrl)}
                disabled={pending}
                className="pl-9"
                {...register("websiteUrl")}
              />
            </IconInput>
          </Field>

          <Field
            id={`${ids}-github`}
            label="GitHub link"
            error={errors.githubUrl?.message}
          >
            <IconInput icon={<GithubMark className="size-4" />}>
              <Input
                id={`${ids}-github`}
                type="url"
                inputMode="url"
                autoComplete="off"
                maxLength={PROJECT_LIMITS.githubUrlMax}
                placeholder="github.com/you/repo (optional)"
                aria-invalid={Boolean(errors.githubUrl)}
                disabled={pending}
                className="pl-9"
                {...register("githubUrl")}
              />
            </IconInput>
          </Field>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={pending}
            >
              Cancel
            </Button>
            <Button type="submit" loading={pending}>
              {pending
                ? editing
                  ? "Saving…"
                  : "Creating…"
                : editing
                  ? "Save changes"
                  : "Create project"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function IconInput({
  icon,
  children,
}: {
  icon: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="relative">
      <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted-foreground">
        {icon}
      </span>
      {children}
    </div>
  );
}

function Field({
  id,
  label,
  hint,
  error,
  required,
  children,
}: {
  id: string;
  label: string;
  hint?: React.ReactNode;
  error?: string;
  required?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="grid gap-2">
      <div className="flex items-baseline justify-between gap-2">
        <Label htmlFor={id}>
          {label}
          {required ? (
            <span aria-hidden className="text-destructive">
              *
            </span>
          ) : null}
        </Label>
        {hint ? (
          <span className="text-xs text-muted-foreground tabular-nums">
            {hint}
          </span>
        ) : null}
      </div>
      {children}
      <FieldError message={error} />
    </div>
  );
}
