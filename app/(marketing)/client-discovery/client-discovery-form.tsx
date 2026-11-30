"use client";

import { useTransition } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";

import { updateClientDiscovery } from "@/actions/client-discovery";
import { RichTextEditor } from "@/components/rich-text/rich-text-editor";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { ClientDiscovery } from "@/types/client-discovery";
import {
  updateClientDiscoverySchema,
  type UpdateClientDiscoveryInput,
  type UpdateClientDiscoveryValues,
} from "@/validations/client-discovery";

export function ClientDiscoveryForm({ initial }: { initial: ClientDiscovery }) {
  const [pending, startTransition] = useTransition();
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
    <form
      className="mt-4 grid gap-6"
      onSubmit={handleSubmit(onSubmit)}
      noValidate
    >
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
          <p className="text-sm text-destructive">{errors.name.message}</p>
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
    </form>
  );
}
