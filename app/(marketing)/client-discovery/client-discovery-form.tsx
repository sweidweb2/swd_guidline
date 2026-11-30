"use client";

import { useEffect, useState, useTransition } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { ChevronDownIcon } from "lucide-react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";

import { updateClientDiscovery } from "@/actions/client-discovery";
import { RichTextEditor } from "@/components/rich-text/rich-text-editor";
import { Button } from "@/components/ui/button";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { ClientDiscovery } from "@/types/client-discovery";
import {
  updateClientDiscoverySchema,
  type UpdateClientDiscoveryInput,
  type UpdateClientDiscoveryValues,
} from "@/validations/client-discovery";

import { OPEN_SECTION_EVENT } from "./events";

export const PAGE_DETAILS_SECTION_ID = "page-details";

export function ClientDiscoveryForm({ initial }: { initial: ClientDiscovery }) {
  const [pending, startTransition] = useTransition();
  const [open, setOpen] = useState(true);

  useEffect(() => {
    const onOpen = (event: Event) => {
      if ((event as CustomEvent<string>).detail === PAGE_DETAILS_SECTION_ID)
        setOpen(true);
    };
    window.addEventListener(OPEN_SECTION_EVENT, onOpen);
    return () => window.removeEventListener(OPEN_SECTION_EVENT, onOpen);
  }, []);
  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors, isDirty },
  } = useForm<UpdateClientDiscoveryInput, unknown, UpdateClientDiscoveryValues>(
    {
      resolver: zodResolver(updateClientDiscoverySchema),
      mode: "onBlur",
      reValidateMode: "onChange",
      defaultValues: {
        name: initial.name,
        description: initial.description,
      },
    },
  );

  function onSubmit(values: UpdateClientDiscoveryValues) {
    startTransition(async () => {
      const result = await updateClientDiscovery(values);
      if (result.status === "success") {
        // Saved values become the new baseline (Save disables until edited).
        reset({ name: values.name, description: result.description });
        toast.success("Changes saved");
        return;
      }
      toast.error(result.message);
    });
  }

  return (
    <Collapsible open={open} onOpenChange={setOpen} asChild>
      <form
        id={PAGE_DETAILS_SECTION_ID}
        className="mt-3 scroll-mt-36"
        onSubmit={handleSubmit(onSubmit)}
        noValidate
      >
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
              <Label htmlFor="client-discovery-name">Name</Label>
              <Input
                id="client-discovery-name"
                autoComplete="off"
                disabled={pending}
                aria-invalid={Boolean(errors.name)}
                className="h-12 text-lg font-semibold sm:h-11"
                {...register("name")}
              />
              {errors.name ? (
                <p className="text-sm text-destructive">
                  {errors.name.message}
                </p>
              ) : null}
            </div>

            <div className="grid gap-2">
              <Label id="client-discovery-description-label">Description</Label>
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
                    aria-labelledby="client-discovery-description-label"
                  />
                )}
              />
              {errors.description ? (
                <p className="text-sm text-destructive">
                  {errors.description.message}
                </p>
              ) : null}
            </div>

            <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-end">
              {isDirty && !pending ? (
                <p className="text-sm text-muted-foreground sm:mr-auto">
                  You have unsaved changes
                </p>
              ) : null}
              <Button
                type="submit"
                disabled={pending || !isDirty}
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
