"use client";

import { useId } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "nextjs-toploader/app";
import { useForm } from "react-hook-form";

import { renamePricingFile } from "@/actions/pricing-files";
import { FieldError } from "@/components/forms/field-error";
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
import { PRICING_FILE_LIMITS } from "@/constants/pricing-files";
import { useActionToast } from "@/hooks/use-action-toast";
import type { PricingFile } from "@/types/pricing-file";
import {
  pricingFileRenameSchema,
  type PricingFileRenameInput,
  type PricingFileRenameValues,
} from "@/validations/pricing-file";

export function RenameFileDialog({
  file,
  open,
  onOpenChange,
}: {
  file: PricingFile;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const ids = useId();
  const router = useRouter();
  const { pending, run } = useActionToast();
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<PricingFileRenameInput, unknown, PricingFileRenameValues>({
    resolver: zodResolver(pricingFileRenameSchema),
    mode: "onBlur",
    reValidateMode: "onChange",
    defaultValues: { name: file.name },
  });

  function onSubmit(values: PricingFileRenameValues) {
    run(() => renamePricingFile(file.id, values.name), {
      success: "File renamed",
      onSuccess: () => {
        onOpenChange(false);
        router.refresh();
      },
    });
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (pending) return;
        onOpenChange(next);
        if (!next) reset({ name: file.name });
      }}
    >
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Rename file</DialogTitle>
          <DialogDescription>
            The new name is also used when the file is downloaded.
          </DialogDescription>
        </DialogHeader>
        <form
          className="grid gap-4"
          onSubmit={handleSubmit(onSubmit)}
          noValidate
        >
          <div className="grid gap-2">
            <Label htmlFor={`${ids}-name`}>File name</Label>
            <Input
              id={`${ids}-name`}
              autoComplete="off"
              maxLength={PRICING_FILE_LIMITS.nameMax}
              aria-invalid={Boolean(errors.name)}
              disabled={pending}
              {...register("name")}
            />
            <FieldError message={errors.name?.message} />
          </div>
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
              {pending ? "Saving…" : "Save"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
