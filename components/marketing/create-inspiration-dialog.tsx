"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { PlusIcon } from "lucide-react";
import { Controller, useForm, useWatch } from "react-hook-form";

import { createInspiration } from "@/actions/inspirations";
import { CategoryCombobox } from "@/components/marketing/category-combobox";
import { FieldError } from "@/components/forms/field-error";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useActionToast } from "@/hooks/use-action-toast";
import { cn } from "@/lib/utils";
import {
  createInspirationFormSchema,
  INSPIRATION_LINK_PREFIX,
  OTHER_CATEGORY_VALUE,
  resolveInspirationCategory,
  stripInspirationLinkPrefix,
  type CreateInspirationFormInput,
  type CreateInspirationFormValues,
} from "@/validations/inspiration";

type CreateInspirationDialogProps = {
  categories: string[];
};

export function CreateInspirationDialog({
  categories,
}: CreateInspirationDialogProps) {
  const [open, setOpen] = useState(false);
  const { pending, run } = useActionToast();
  const {
    register,
    handleSubmit,
    control,
    reset,
    setValue,
    formState: { errors },
  } = useForm<CreateInspirationFormInput, unknown, CreateInspirationFormValues>(
    {
      resolver: zodResolver(createInspirationFormSchema),
      mode: "onBlur",
      reValidateMode: "onChange",
      defaultValues: {
        path: "",
        categoryKey: "",
        customCategory: "",
      },
    },
  );

  const categoryKey = useWatch({ control, name: "categoryKey" });
  const showCustomCategory = categoryKey === OTHER_CATEGORY_VALUE;
  const {
    onChange: onPathChange,
    onBlur: onPathBlur,
    ...pathField
  } = register("path");

  function closeAndReset(next = false) {
    setOpen(next);
    if (!next) reset();
  }

  function onSubmit(values: CreateInspirationFormValues) {
    const category = resolveInspirationCategory(
      values.categoryKey,
      values.customCategory,
    );
    run(() => createInspiration({ path: values.path, category }), {
      success: "Inspiration added",
      onSuccess: () => closeAndReset(),
    });
  }

  return (
    <Dialog open={open} onOpenChange={closeAndReset}>
      <DialogTrigger asChild>
        <Button className="min-h-11 w-full sm:min-h-8 sm:w-auto">
          <PlusIcon />
          Add inspiration
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Add inspiration</DialogTitle>
          <DialogDescription>
            Save a site path and category. Categories come from existing
            inspirations, or create a new one.
          </DialogDescription>
        </DialogHeader>
        <form
          className="grid gap-4"
          onSubmit={handleSubmit(onSubmit)}
          noValidate
        >
          <div className="grid gap-2">
            <Label htmlFor="inspiration-path">Link</Label>
            <div
              className={cn(
                "flex min-h-11 items-stretch overflow-hidden rounded-lg border border-input bg-transparent dark:bg-input/30 sm:min-h-8",
                errors.path && "border-destructive ring-3 ring-destructive/20",
              )}
            >
              <span
                aria-hidden
                className="flex shrink-0 items-center border-r border-input bg-muted/60 px-2.5 font-mono text-sm text-muted-foreground select-none"
              >
                {INSPIRATION_LINK_PREFIX}
              </span>
              <Input
                id="inspiration-path"
                type="text"
                inputMode="url"
                placeholder="example.com"
                autoComplete="url"
                spellCheck={false}
                aria-invalid={Boolean(errors.path)}
                aria-describedby="inspiration-path-hint"
                className="min-h-11 rounded-none border-0 bg-transparent shadow-none focus-visible:ring-0 sm:min-h-8 dark:bg-transparent"
                {...pathField}
                onBlur={onPathBlur}
                onChange={(event) => {
                  const next = stripInspirationLinkPrefix(event.target.value);
                  event.target.value = next;
                  void onPathChange(event);
                }}
                onPaste={(event) => {
                  event.preventDefault();
                  const pasted = event.clipboardData.getData("text");
                  const next = stripInspirationLinkPrefix(pasted);
                  setValue("path", next, {
                    shouldDirty: true,
                    shouldValidate: true,
                  });
                }}
              />
            </div>
            {errors.path ? (
              <p className="text-sm text-destructive">{errors.path.message}</p>
            ) : (
              <p
                id="inspiration-path-hint"
                className="text-xs text-muted-foreground"
              >
                Domain only — https:// is fixed (e.g. example.com)
              </p>
            )}
          </div>

          <div className="grid gap-2">
            <Label htmlFor="inspiration-category">Category</Label>
            <Controller
              control={control}
              name="categoryKey"
              render={({ field }) => (
                <CategoryCombobox
                  id="inspiration-category"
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

          {showCustomCategory ? (
            <div className="grid gap-2">
              <Label htmlFor="inspiration-custom-category">New category</Label>
              <Input
                id="inspiration-custom-category"
                placeholder="e.g. Portfolio"
                autoComplete="off"
                aria-invalid={Boolean(errors.customCategory)}
                {...register("customCategory")}
              />
              <FieldError message={errors.customCategory?.message} />
            </div>
          ) : null}

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => closeAndReset()}
              disabled={pending}
            >
              Cancel
            </Button>
            <Button type="submit" loading={pending}>
              {pending ? "Saving…" : "Save"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
