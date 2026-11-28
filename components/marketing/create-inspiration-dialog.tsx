"use client";

import { useState, useTransition } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { PlusIcon } from "lucide-react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";

import { createInspiration } from "@/actions/inspirations";
import { CategoryCombobox } from "@/components/marketing/category-combobox";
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
import {
  createInspirationFormSchema,
  OTHER_CATEGORY_VALUE,
  resolveInspirationCategory,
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
  const [pending, startTransition] = useTransition();
  const {
    register,
    handleSubmit,
    control,
    watch,
    reset,
    formState: { errors },
  } = useForm<CreateInspirationFormInput, unknown, CreateInspirationFormValues>(
    {
      resolver: zodResolver(createInspirationFormSchema),
      mode: "onBlur",
      reValidateMode: "onChange",
      defaultValues: {
        path: "https://",
        categoryKey: "",
        customCategory: "",
      },
    },
  );

  const categoryKey = watch("categoryKey");
  const showCustomCategory = categoryKey === OTHER_CATEGORY_VALUE;

  function onSubmit(values: CreateInspirationFormValues) {
    const category = resolveInspirationCategory(
      values.categoryKey,
      values.customCategory,
    );

    startTransition(async () => {
      const result = await createInspiration({
        path: values.path,
        category,
      });

      if (result.status === "success") {
        toast.success("Inspiration added");
        reset();
        setOpen(false);
        return;
      }
      toast.error(result.message);
    });
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) reset();
      }}
    >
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
            <Input
              id="inspiration-path"
              type="url"
              inputMode="url"
              placeholder="https://example.com"
              autoComplete="url"
              spellCheck={false}
              aria-invalid={Boolean(errors.path)}
              aria-describedby="inspiration-path-hint"
              {...register("path")}
            />
            {errors.path ? (
              <p className="text-sm text-destructive">{errors.path.message}</p>
            ) : (
              <p
                id="inspiration-path-hint"
                className="text-xs text-muted-foreground"
              >
                https:// only · public domain with a TLD (e.g. example.com)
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
            {errors.categoryKey ? (
              <p className="text-sm text-destructive">
                {errors.categoryKey.message}
              </p>
            ) : null}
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
              {errors.customCategory ? (
                <p className="text-sm text-destructive">
                  {errors.customCategory.message}
                </p>
              ) : null}
            </div>
          ) : null}

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
              disabled={pending}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={pending}>
              {pending ? "Saving…" : "Save"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
