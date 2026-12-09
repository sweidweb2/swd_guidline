"use client";

import { useId, useTransition } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "nextjs-toploader/app";
import { Controller, useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";

import { createCvSection, updateCvSection } from "@/actions/cv";
import { RichTextEditor } from "@/components/rich-text/rich-text-editor";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { CV_SECTION_LIMITS } from "@/constants/cv";
import { cn } from "@/lib/utils";
import type { CvSection } from "@/types/cv";
import {
  cvSectionFormSchema,
  type CvSectionFormInput,
  type CvSectionFormValues,
} from "@/validations/cv";

/** Inline form to add a section to a CV or edit one. */
export function CvSectionForm({
  cvId,
  section,
  onDone,
}: {
  cvId: string;
  /** Set to edit; leave out to add a new section. */
  section?: CvSection;
  onDone: () => void;
}) {
  const ids = useId();
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const {
    register,
    control,
    handleSubmit,
    formState: { errors, isDirty },
  } = useForm<CvSectionFormInput, unknown, CvSectionFormValues>({
    resolver: zodResolver(cvSectionFormSchema),
    mode: "onBlur",
    reValidateMode: "onChange",
    defaultValues: { name: section?.name ?? "", body: section?.body ?? "" },
  });

  // Formatted length (HTML) — what the limit counts.
  const bodyLength = useWatch({ control, name: "body" })?.length ?? 0;
  const overLimit = bodyLength > CV_SECTION_LIMITS.bodyMax;
  const nearLimit = bodyLength > CV_SECTION_LIMITS.bodyMax * 0.9;

  function onSubmit(values: CvSectionFormValues) {
    startTransition(async () => {
      const result = section
        ? await updateCvSection(section.id, values)
        : await createCvSection(cvId, values);
      if (result.status !== "success") {
        toast.error(result.message);
        return;
      }
      toast.success(section ? "Section saved" : "Section added");
      onDone();
      router.refresh();
    });
  }

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      noValidate
      className="grid gap-4 rounded-xl border border-primary/40 bg-card p-4 shadow-sm sm:p-5"
      aria-label={section ? `Edit ${section.name}` : "New section"}
    >
      <div className="grid gap-2">
        <Label htmlFor={`${ids}-name`}>
          Section name
          <span aria-hidden className="text-destructive">
            *
          </span>
        </Label>
        <Input
          id={`${ids}-name`}
          autoFocus
          autoComplete="off"
          maxLength={CV_SECTION_LIMITS.nameMax}
          placeholder="e.g. Experience, Education, Skills"
          aria-invalid={Boolean(errors.name)}
          disabled={pending}
          {...register("name")}
        />
        {errors.name ? (
          <p className="text-sm text-destructive">{errors.name.message}</p>
        ) : null}
      </div>

      <div className="grid gap-2">
        <div className="flex items-baseline justify-between gap-2">
          <Label id={`${ids}-body-label`}>Content</Label>
          <span
            id={`${ids}-body-count`}
            className={cn(
              "text-xs text-muted-foreground tabular-nums",
              nearLimit && "text-amber-700 dark:text-amber-300",
              overLimit && "font-medium text-destructive",
            )}
          >
            {bodyLength.toLocaleString("en-US")} /{" "}
            {CV_SECTION_LIMITS.bodyMax.toLocaleString("en-US")}
          </span>
        </div>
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
              aria-describedby={`${ids}-body-count`}
              contentClassName="min-h-40"
            />
          )}
        />
        {errors.body ? (
          <p className="text-sm text-destructive">{errors.body.message}</p>
        ) : null}
      </div>

      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Button
          type="button"
          variant="outline"
          onClick={onDone}
          disabled={pending}
          className="min-h-11 sm:min-h-8"
        >
          Cancel
        </Button>
        <Button
          type="submit"
          loading={pending}
          disabled={overLimit || (Boolean(section) && !isDirty)}
          className="min-h-11 sm:min-h-8"
        >
          {pending ? "Saving…" : section ? "Save section" : "Add section"}
        </Button>
      </div>
    </form>
  );
}
