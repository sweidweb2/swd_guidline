"use client";

import { useId, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { RotateCwIcon, Trash2Icon } from "lucide-react";
import { Controller, useForm, useWatch } from "react-hook-form";

import {
  createConcept,
  deleteConcept,
  updateConcept,
} from "@/actions/concepts";
import { FieldError } from "@/components/forms/field-error";
import { RichTextEditor } from "@/components/rich-text/rich-text-editor";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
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
import { Skeleton } from "@/components/ui/skeleton";
import { CONCEPT_LIMITS } from "@/constants/concepts";
import { useActionToast } from "@/hooks/use-action-toast";
import { useConceptResources } from "@/hooks/use-concept-resources";
import { cn } from "@/lib/utils";
import type { ConceptResources, ConceptSummary } from "@/types/concept";
import {
  conceptFormSchema,
  type ConceptFormInput,
  type ConceptFormValues,
} from "@/validations/concept";

/**
 * Create a concept, or edit / delete one. Editing first loads the concept's
 * resources (usually already cached from its modal).
 */
export function ConceptFormDialog({
  open,
  onOpenChange,
  concept,
  conceptCount,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Set to edit; leave out to create. */
  concept?: ConceptSummary;
  /** How many concepts exist now (sets the last position). */
  conceptCount: number;
}) {
  // While saving, the dialog can't be closed (see ConceptForm).
  const [busy, setBusy] = useState(false);

  return (
    <Dialog open={open} onOpenChange={(next) => !busy && onOpenChange(next)}>
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{concept ? "Edit concept" : "New concept"}</DialogTitle>
          <DialogDescription>
            A short name, its place in the list, and any resources (notes,
            links).
          </DialogDescription>
        </DialogHeader>
        {concept ? (
          <EditLoader
            concept={concept}
            conceptCount={conceptCount}
            onDone={() => onOpenChange(false)}
            onBusyChange={setBusy}
          />
        ) : (
          <ConceptForm
            lastPosition={conceptCount + 1}
            onDone={() => onOpenChange(false)}
            onBusyChange={setBusy}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

function EditLoader({
  concept,
  conceptCount,
  onDone,
  onBusyChange,
}: {
  concept: ConceptSummary;
  conceptCount: number;
  onDone: () => void;
  onBusyChange: (busy: boolean) => void;
}) {
  const state = useConceptResources(concept.id, concept.updatedAt);

  if (state.status === "loading") {
    return (
      <div className="grid gap-4" aria-busy="true">
        <span className="sr-only">Loading the concept…</span>
        <Skeleton className="h-9" />
        <Skeleton className="h-9 sm:max-w-40" />
        <Skeleton className="h-48" />
      </div>
    );
  }
  if (state.status === "error") {
    return (
      <div className="flex flex-col items-center gap-3 py-6 text-center">
        <p className="text-sm text-destructive">{state.message}</p>
        <Button
          type="button"
          variant="outline"
          onClick={state.retry}
          className="min-h-11 sm:min-h-8"
        >
          <RotateCwIcon />
          Try again
        </Button>
      </div>
    );
  }
  return (
    <ConceptForm
      concept={concept}
      loaded={state.data}
      lastPosition={conceptCount}
      onDone={onDone}
      onBusyChange={onBusyChange}
    />
  );
}

function ConceptForm({
  concept,
  loaded,
  lastPosition,
  onDone,
  onBusyChange,
}: {
  concept?: ConceptSummary;
  loaded?: ConceptResources;
  lastPosition: number;
  onDone: () => void;
  onBusyChange: (busy: boolean) => void;
}) {
  const ids = useId();
  const { pending: saving, run } = useActionToast();
  const { pending: deleting, run: runDelete } = useActionToast();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const pending = saving || deleting;

  const {
    register,
    control,
    handleSubmit,
    formState: { errors, isDirty },
  } = useForm<ConceptFormInput, unknown, ConceptFormValues>({
    resolver: zodResolver(conceptFormSchema),
    mode: "onBlur",
    reValidateMode: "onChange",
    defaultValues: {
      name: loaded?.name ?? concept?.name ?? "",
      order: concept?.order ?? lastPosition,
      resources: loaded?.resources ?? "",
    },
  });

  // Formatted length (HTML) — what the limit counts.
  const resourcesLength = useWatch({ control, name: "resources" })?.length ?? 0;
  const overLimit = resourcesLength > CONCEPT_LIMITS.resourcesMax;
  const nearLimit = resourcesLength > CONCEPT_LIMITS.resourcesMax * 0.9;

  function onSubmit(values: ConceptFormValues) {
    onBusyChange(true);
    run(
      () =>
        concept
          ? updateConcept(
              concept.id,
              values,
              loaded?.updatedAt ?? concept.updatedAt,
            )
          : createConcept(values),
      {
        success: concept ? "Concept saved" : "Concept added",
        onSuccess: () => {
          onBusyChange(false);
          onDone();
        },
        onError: () => onBusyChange(false),
      },
    );
  }

  function onDelete() {
    if (!concept) return;
    onBusyChange(true);
    runDelete(() => deleteConcept(concept.id), {
      success: "Concept deleted",
      onSuccess: () => {
        onBusyChange(false);
        setConfirmDelete(false);
        onDone();
      },
      onError: () => onBusyChange(false),
    });
  }

  return (
    <>
      <form
        onSubmit={handleSubmit(onSubmit)}
        noValidate
        className="grid gap-4"
        aria-label={concept ? `Edit ${concept.name}` : "New concept"}
      >
        <div className="grid gap-4 sm:grid-cols-[1fr_9rem]">
          <div className="grid gap-2">
            <Label htmlFor={`${ids}-name`}>
              Name
              <span aria-hidden className="text-destructive">
                *
              </span>
            </Label>
            <Input
              id={`${ids}-name`}
              autoFocus
              autoComplete="off"
              maxLength={CONCEPT_LIMITS.nameMax}
              placeholder="e.g. Closures"
              aria-invalid={Boolean(errors.name)}
              disabled={pending}
              {...register("name")}
            />
            <FieldError message={errors.name?.message} />
          </div>

          <div className="grid content-start gap-2">
            <Label htmlFor={`${ids}-order`}>
              Order
              <span aria-hidden className="text-destructive">
                *
              </span>
            </Label>
            <Input
              id={`${ids}-order`}
              type="number"
              inputMode="numeric"
              min={1}
              max={lastPosition}
              step={1}
              aria-invalid={Boolean(errors.order)}
              aria-describedby={`${ids}-order-help`}
              disabled={pending}
              {...register("order")}
            />
            <p
              id={`${ids}-order-help`}
              className="text-xs text-muted-foreground tabular-nums"
            >
              1 = first · {lastPosition} = last
            </p>
            <FieldError message={errors.order?.message} />
          </div>
        </div>

        <div className="grid gap-2">
          <div className="flex items-baseline justify-between gap-2">
            <Label id={`${ids}-resources-label`}>Resources</Label>
            <span
              id={`${ids}-resources-count`}
              className={cn(
                "text-xs text-muted-foreground tabular-nums",
                nearLimit && "text-amber-700 dark:text-amber-300",
                overLimit && "font-medium text-destructive",
              )}
            >
              {resourcesLength.toLocaleString("en-US")} /{" "}
              {CONCEPT_LIMITS.resourcesMax.toLocaleString("en-US")}
            </span>
          </div>
          <Controller
            control={control}
            name="resources"
            render={({ field }) => (
              <RichTextEditor
                value={field.value}
                onChange={field.onChange}
                onBlur={field.onBlur}
                disabled={pending}
                invalid={Boolean(errors.resources) || overLimit}
                allowLinks
                aria-labelledby={`${ids}-resources-label`}
                aria-describedby={`${ids}-resources-count`}
                contentClassName="min-h-48"
              />
            )}
          />
          <FieldError message={errors.resources?.message} />
        </div>

        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center">
          {concept ? (
            <Button
              type="button"
              variant="ghost"
              onClick={() => setConfirmDelete(true)}
              disabled={pending}
              className="min-h-11 text-destructive hover:bg-destructive/10 hover:text-destructive sm:mr-auto sm:min-h-8"
            >
              <Trash2Icon />
              Delete
            </Button>
          ) : null}
          <Button
            type="button"
            variant="outline"
            onClick={onDone}
            disabled={pending}
            className="min-h-11 sm:ml-auto sm:min-h-8"
          >
            Cancel
          </Button>
          <Button
            type="submit"
            loading={saving}
            disabled={deleting || overLimit || (Boolean(concept) && !isDirty)}
            className="min-h-11 sm:min-h-8"
          >
            {saving ? "Saving…" : concept ? "Save concept" : "Add concept"}
          </Button>
        </div>
      </form>

      {concept ? (
        <AlertDialog
          open={confirmDelete}
          onOpenChange={(next) => !deleting && setConfirmDelete(next)}
        >
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete “{concept.name}”?</AlertDialogTitle>
              <AlertDialogDescription>
                The concept and its resources are removed for good. The concepts
                after it move up one place.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel disabled={deleting}>Cancel</AlertDialogCancel>
              <AlertDialogAction
                loading={deleting}
                onClick={(event) => {
                  event.preventDefault();
                  onDelete();
                }}
                className="bg-destructive text-white hover:bg-destructive/90"
              >
                {deleting ? "Deleting…" : "Delete"}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      ) : null}
    </>
  );
}
