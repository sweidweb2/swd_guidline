"use client";

import { useId, type ReactNode } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm, useWatch } from "react-hook-form";

import {
  createFreelanceProject,
  updateFreelanceProject,
} from "@/actions/freelance-projects";
import { FieldError } from "@/components/forms/field-error";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  FREELANCE_PROJECT_LIMITS as L,
  FREELANCE_PROJECT_STATUSES,
  FREELANCE_PROJECT_STATUS_LABELS,
  FREELANCE_PROJECT_TYPES,
  FREELANCE_PROJECT_TYPE_LABELS,
} from "@/constants/freelance-projects";
import { useActionToast } from "@/hooks/use-action-toast";
import { cn } from "@/lib/utils";
import type { FreelanceProject } from "@/types/freelance-project";
import {
  freelanceProjectSchema,
  type FreelanceProjectInput,
  type FreelanceProjectValues,
} from "@/validations/freelance-project";

function Field({
  id,
  label,
  required,
  error,
  hint,
  className,
  children,
}: {
  id: string;
  label: string;
  required?: boolean;
  error?: string;
  hint?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={cn("grid content-start gap-2", className)}>
      <Label htmlFor={id}>
        {label}
        {required ? (
          <span aria-hidden className="text-destructive">
            *
          </span>
        ) : null}
      </Label>
      {children}
      {hint ? (
        <p id={`${id}-hint`} className="text-xs text-muted-foreground">
          {hint}
        </p>
      ) : null}
      <FieldError message={error} />
    </div>
  );
}

function toInput(
  project: FreelanceProject | undefined,
  today: string,
): FreelanceProjectInput {
  return {
    clientName: project?.clientName ?? "",
    clientNumber: project?.clientNumber ?? "",
    niche: project?.niche ?? "",
    name: project?.name ?? "",
    description: project?.description ?? "",
    type: project?.type ?? "web",
    status: project?.status ?? "lead",
    startDate: project?.startDate ?? today,
    deadline: project?.deadline ?? "",
    completedAt: project?.completedAt ?? "",
    repoUrl: project?.repoUrl ?? "",
    liveUrl: project?.liveUrl ?? "",
    notes: project?.notes ?? "",
  };
}

/** Create a freelance project, or edit one. */
export function FreelanceProjectFormDialog({
  project,
  today,
  onOpenChange,
}: {
  /** Set to edit; leave out to create. */
  project?: FreelanceProject;
  /** YYYY-MM-DD: default start date, and the completion date's default. */
  today: string;
  onOpenChange: (open: boolean) => void;
}) {
  const ids = useId();
  const id = (name: string) => `${ids}-${name}`;
  const { pending, run } = useActionToast();

  const {
    register,
    control,
    handleSubmit,
    setValue,
    getValues,
    formState: { errors, isDirty },
  } = useForm<FreelanceProjectInput, unknown, FreelanceProjectValues>({
    resolver: zodResolver(freelanceProjectSchema),
    mode: "onBlur",
    reValidateMode: "onChange",
    defaultValues: toInput(project, today),
  });

  const status = useWatch({ control, name: "status" });
  const descriptionLength =
    useWatch({ control, name: "description" })?.length ?? 0;
  const notesLength = useWatch({ control, name: "notes" })?.length ?? 0;

  // While saving, the dialog stays open.
  function close() {
    if (!pending) onOpenChange(false);
  }

  // Validated here; the action gets the raw form input and parses it again
  // with the same schema.
  function onSubmit() {
    const values = getValues();
    run(
      () =>
        project
          ? updateFreelanceProject(project.id, values, project.updatedAt)
          : createFreelanceProject(values),
      {
        success: project ? "Project saved" : "Project added",
        onSuccess: () => onOpenChange(false),
      },
    );
  }

  const text = (name: keyof FreelanceProjectInput) => ({
    id: id(name),
    "aria-invalid": Boolean(errors[name]),
    disabled: pending,
    ...register(name),
  });

  return (
    <Dialog open onOpenChange={(next) => !next && close()}>
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{project ? "Edit project" : "New project"}</DialogTitle>
          <DialogDescription>
            Fields marked * are required. Dates use your calendar day.
          </DialogDescription>
        </DialogHeader>

        <form
          onSubmit={handleSubmit(onSubmit)}
          noValidate
          className="grid gap-5"
          aria-label={project ? `Edit ${project.name}` : "New project"}
        >
          <fieldset className="grid gap-4 sm:grid-cols-2" disabled={pending}>
            <legend className="mb-2 text-sm font-semibold text-foreground">
              Client
            </legend>
            <Field
              id={id("clientName")}
              label="Client name"
              required
              error={errors.clientName?.message}
            >
              <Input
                autoFocus
                autoComplete="off"
                maxLength={L.clientNameMax}
                {...text("clientName")}
              />
            </Field>
            <Field
              id={id("clientNumber")}
              label="Client number"
              error={errors.clientNumber?.message}
            >
              <Input
                type="tel"
                inputMode="tel"
                autoComplete="off"
                placeholder="+961 70 123 456"
                maxLength={L.clientNumberMax}
                {...text("clientNumber")}
              />
            </Field>
            <Field
              id={id("niche")}
              label="Niche"
              error={errors.niche?.message}
              className="sm:col-span-2"
            >
              <Input
                autoComplete="off"
                placeholder="e.g. Healthcare, Real estate"
                maxLength={L.nicheMax}
                {...text("niche")}
              />
            </Field>
          </fieldset>

          <fieldset className="grid gap-4 sm:grid-cols-2" disabled={pending}>
            <legend className="mb-2 text-sm font-semibold text-foreground">
              Project
            </legend>
            <Field
              id={id("name")}
              label="Project name"
              required
              error={errors.name?.message}
              className="sm:col-span-2"
            >
              <Input
                autoComplete="off"
                maxLength={L.nameMax}
                {...text("name")}
              />
            </Field>
            <Field
              id={id("description")}
              label="Description"
              error={errors.description?.message}
              hint={`${descriptionLength} / ${L.descriptionMax}`}
              className="sm:col-span-2"
            >
              <Textarea
                rows={3}
                maxLength={L.descriptionMax}
                placeholder="Short summary of the project"
                aria-describedby={`${id("description")}-hint`}
                {...text("description")}
              />
            </Field>

            <Field
              id={id("type")}
              label="Type"
              required
              error={errors.type?.message}
            >
              <Controller
                control={control}
                name="type"
                render={({ field }) => (
                  <Select
                    value={field.value}
                    onValueChange={field.onChange}
                    disabled={pending}
                  >
                    <SelectTrigger
                      id={id("type")}
                      aria-invalid={Boolean(errors.type)}
                      className="h-10 w-full sm:h-9"
                      onBlur={field.onBlur}
                    >
                      <SelectValue placeholder="Pick a type" />
                    </SelectTrigger>
                    <SelectContent position="popper" align="start">
                      {FREELANCE_PROJECT_TYPES.map((type) => (
                        <SelectItem key={type} value={type}>
                          {FREELANCE_PROJECT_TYPE_LABELS[type]}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
            </Field>

            <Field
              id={id("status")}
              label="Status"
              required
              error={errors.status?.message}
            >
              <Controller
                control={control}
                name="status"
                render={({ field }) => (
                  <Select
                    value={field.value}
                    onValueChange={(value) => {
                      field.onChange(value);
                      // Completing a project: suggest today as its finish date.
                      if (value === "completed" && !getValues("completedAt")) {
                        setValue("completedAt", today, { shouldDirty: true });
                      }
                    }}
                    disabled={pending}
                  >
                    <SelectTrigger
                      id={id("status")}
                      aria-invalid={Boolean(errors.status)}
                      className="h-10 w-full sm:h-9"
                      onBlur={field.onBlur}
                    >
                      <SelectValue placeholder="Pick a status" />
                    </SelectTrigger>
                    <SelectContent position="popper" align="start">
                      {FREELANCE_PROJECT_STATUSES.map((value) => (
                        <SelectItem key={value} value={value}>
                          {FREELANCE_PROJECT_STATUS_LABELS[value]}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
            </Field>
          </fieldset>

          <fieldset className="grid gap-4 sm:grid-cols-3" disabled={pending}>
            <legend className="mb-2 text-sm font-semibold text-foreground">
              Dates
            </legend>
            <Field
              id={id("startDate")}
              label="Start date"
              required
              error={errors.startDate?.message}
            >
              <Input
                type="date"
                min="2000-01-01"
                max="2100-12-31"
                {...text("startDate")}
              />
            </Field>
            <Field
              id={id("deadline")}
              label="Deadline"
              error={errors.deadline?.message}
            >
              <Input
                type="date"
                min="2000-01-01"
                max="2100-12-31"
                {...text("deadline")}
              />
            </Field>
            {status === "completed" ? (
              <Field
                id={id("completedAt")}
                label="Completed on"
                required
                error={errors.completedAt?.message}
              >
                <Input
                  type="date"
                  min="2000-01-01"
                  max="2100-12-31"
                  {...text("completedAt")}
                />
              </Field>
            ) : (
              <p className="self-end pb-2 text-xs text-muted-foreground">
                The completion date is asked for when the status is Completed.
              </p>
            )}
          </fieldset>

          <fieldset className="grid gap-4 sm:grid-cols-2" disabled={pending}>
            <legend className="mb-2 text-sm font-semibold text-foreground">
              Links &amp; notes
            </legend>
            <Field
              id={id("repoUrl")}
              label="Repository URL"
              error={errors.repoUrl?.message}
            >
              <Input
                type="url"
                inputMode="url"
                autoComplete="off"
                placeholder="github.com/you/project"
                maxLength={L.urlMax}
                {...text("repoUrl")}
              />
            </Field>
            <Field
              id={id("liveUrl")}
              label="Live URL"
              error={errors.liveUrl?.message}
            >
              <Input
                type="url"
                inputMode="url"
                autoComplete="off"
                placeholder="client-site.com"
                maxLength={L.urlMax}
                {...text("liveUrl")}
              />
            </Field>
            <Field
              id={id("notes")}
              label="Notes"
              error={errors.notes?.message}
              hint={`${notesLength.toLocaleString("en-US")} / ${L.notesMax.toLocaleString("en-US")}`}
              className="sm:col-span-2"
            >
              <Textarea
                rows={4}
                maxLength={L.notesMax}
                aria-describedby={`${id("notes")}-hint`}
                {...text("notes")}
              />
            </Field>
          </fieldset>

          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button
              type="button"
              variant="outline"
              onClick={close}
              disabled={pending}
              className="min-h-11 sm:min-h-8"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              loading={pending}
              disabled={Boolean(project) && !isDirty}
              className="min-h-11 sm:min-h-8"
            >
              {pending ? "Saving…" : project ? "Save project" : "Add project"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
