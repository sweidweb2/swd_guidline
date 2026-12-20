"use client";

import { useEffect, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { ChevronDownIcon } from "lucide-react";
import { Controller, useForm } from "react-hook-form";

import { BarSaveButton } from "@/components/content/bar-slot";
import { FieldError } from "@/components/forms/field-error";
import { RichTextEditor } from "@/components/rich-text/rich-text-editor";
import { Button } from "@/components/ui/button";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useActionToast } from "@/hooks/use-action-toast";
import { cn } from "@/lib/utils";
import {
  pageDetailsSchema,
  type PageDetailsInput,
  type PageDetailsValues,
} from "@/validations/page-details";

export const PAGE_DETAILS_SECTION_ID = "page-details";

export type PageDetailsActionResult =
  | { status: "success"; description: string; updatedAt: string }
  | { status: "error" | "validation_error"; message: string };

type PageDetailsFormProps = {
  /** `updatedAt`: the version loaded (the row's updated_at). */
  initial: { name: string; description: string; updatedAt: string };
  /**
   * Server action that saves the values. It is given the version the form
   * last loaded or saved and refuses the save if the row changed since.
   */
  action: (
    values: PageDetailsValues,
    updatedAt: string,
  ) => Promise<PageDetailsActionResult>;
  /** Prefix for input ids (unique per page). */
  idPrefix: string;
  /** Window event whose detail === PAGE_DETAILS_SECTION_ID re-opens it. */
  openEvent?: string;
  /** Label for the rich-text field (default "Description"). */
  textLabel?: string;
  /** Allow tables in the rich-text field (max 4 columns). */
  allowTables?: boolean;
  /** Put Save in the sticky edit bar (pages with one Save for everything). */
  saveInBar?: boolean;
};

/** Collapsible "Page details" form: name + rich-text description. */
export function PageDetailsForm({
  initial,
  action,
  idPrefix,
  openEvent,
  textLabel = "Description",
  allowTables = false,
  saveInBar = false,
}: PageDetailsFormProps) {
  const { pending, run } = useActionToast();
  const [open, setOpen] = useState(true);
  // The version being edited; each save moves it forward.
  const [version, setVersion] = useState(initial.updatedAt);

  useEffect(() => {
    if (!openEvent) return;
    const onOpen = (event: Event) => {
      if ((event as CustomEvent<string>).detail === PAGE_DETAILS_SECTION_ID)
        setOpen(true);
    };
    window.addEventListener(openEvent, onOpen);
    return () => window.removeEventListener(openEvent, onOpen);
  }, [openEvent]);
  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors, isDirty },
  } = useForm<PageDetailsInput, unknown, PageDetailsValues>({
    resolver: zodResolver(pageDetailsSchema),
    mode: "onBlur",
    reValidateMode: "onChange",
    defaultValues: {
      name: initial.name,
      description: initial.description,
    },
  });

  function onSubmit(values: PageDetailsValues) {
    run(() => action(values, version), {
      success: "Changes saved",
      // Saved values become the new baseline (Save disables until edited).
      onSuccess: (result) => {
        setVersion(result.updatedAt);
        reset({ name: values.name, description: result.description });
      },
    });
  }

  return (
    <Collapsible open={open} onOpenChange={setOpen} asChild>
      <form
        id={PAGE_DETAILS_SECTION_ID}
        className="mt-3 scroll-mt-36"
        onSubmit={handleSubmit(onSubmit, () => {
          // Saving from the bar while collapsed: reveal the errors.
          setOpen(true);
          document
            .getElementById(PAGE_DETAILS_SECTION_ID)
            ?.scrollIntoView({ behavior: "smooth", block: "start" });
        })}
        noValidate
      >
        {saveInBar ? (
          <BarSaveButton
            formId={PAGE_DETAILS_SECTION_ID}
            pending={pending}
            dirty={isDirty}
          />
        ) : null}
        <div className="flex items-center justify-between gap-3">
          <h2 className="flex items-center gap-2 font-heading text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
            Page details
            {isDirty ? (
              <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-xs font-medium text-amber-700 dark:text-amber-300">
                Unsaved
              </span>
            ) : null}
          </h2>
          <CollapsibleTrigger asChild>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label="Show or hide page details"
              title="Show or hide page details"
              className="size-11 shrink-0 text-muted-foreground sm:size-9 [&[data-state=open]>svg]:rotate-180"
            >
              <ChevronDownIcon className="size-5 transition-transform duration-200" />
            </Button>
          </CollapsibleTrigger>
        </div>
        {/* Fields unmount when collapsed; RHF keeps their unsaved values.
            The -mx/px pair leaves room so focus rings aren't clipped by the
            collapsible's overflow-hidden (same thickness on every side). */}
        <CollapsibleContent className="-mx-1.5 px-1.5 pb-1.5">
          <div className="grid gap-6 pt-4">
            <div className="grid gap-2">
              <Label htmlFor={`${idPrefix}-name`}>Name</Label>
              <Input
                id={`${idPrefix}-name`}
                autoComplete="off"
                disabled={pending}
                aria-invalid={Boolean(errors.name)}
                className="h-12 text-lg font-semibold sm:h-11"
                {...register("name")}
              />
              <FieldError message={errors.name?.message} />
            </div>

            <div className="grid gap-2">
              <Label id={`${idPrefix}-description-label`}>{textLabel}</Label>
              <Controller
                control={control}
                name="description"
                render={({ field }) => (
                  <RichTextEditor
                    value={field.value}
                    onChange={field.onChange}
                    onBlur={field.onBlur}
                    disabled={pending}
                    invalid={Boolean(errors.description)}
                    aria-labelledby={`${idPrefix}-description-label`}
                    allowTables={allowTables}
                    contentClassName={
                      allowTables ? "[&_.ProseMirror]:min-h-[18rem]" : undefined
                    }
                  />
                )}
              />
              <FieldError message={errors.description?.message} />
            </div>

            <div
              className={cn(
                "flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-end",
                saveInBar && "hidden",
              )}
            >
              {isDirty && !pending ? (
                <p className="text-sm text-muted-foreground sm:mr-auto">
                  You have unsaved changes
                </p>
              ) : null}
              <Button
                type="submit"
                loading={pending}
                disabled={!isDirty}
                className="min-h-11 w-full sm:min-h-9 sm:w-auto sm:px-5"
              >
                {pending ? "Saving…" : "Save"}
              </Button>
            </div>
          </div>
        </CollapsibleContent>
      </form>
    </Collapsible>
  );
}
