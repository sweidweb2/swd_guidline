"use client";

import { useDeferredValue, useId, useTransition } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "nextjs-toploader/app";
import { useForm, useWatch, type Control } from "react-hook-form";
import { toast } from "sonner";

import {
  createIllustration,
  updateIllustration,
} from "@/actions/illustrations";
import { FieldError } from "@/components/forms/field-error";
import { CharCount } from "@/components/forms/watched";
import { IllustrationPreview } from "@/components/media/illustration-preview";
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
import { ILLUSTRATION_LIMITS } from "@/constants/illustrations";
import { looksLikeSvg } from "@/lib/svg";
import type { Illustration } from "@/types/illustration";
import {
  illustrationSchema,
  type IllustrationInput,
  type IllustrationValues,
} from "@/validations/illustration";

function defaultsOf(illustration?: Illustration): IllustrationInput {
  return { name: illustration?.name ?? "", svg: illustration?.svg ?? "" };
}

/** Create or edit an illustration, with a live preview of the pasted SVG. */
/** Live preview of the pasted SVG; only this part re-renders while typing. */
function SvgPreview({ control }: { control: Control<IllustrationInput> }) {
  const [name, svg] = useWatch({ control, name: ["name", "svg"] });
  const trimmedSvg = useDeferredValue(svg?.trim() ?? "");
  return looksLikeSvg(trimmedSvg) ? (
    <IllustrationPreview
      svg={trimmedSvg}
      name={name?.trim() || "Illustration preview"}
      className="border border-border"
    />
  ) : (
    <div className="flex aspect-square items-center justify-center rounded-lg border border-dashed border-border bg-muted/40 p-4 text-center text-xs text-muted-foreground">
      Paste SVG code to see it here
    </div>
  );
}

export function IllustrationFormDialog({
  open,
  onOpenChange,
  illustration,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Set to edit this illustration; leave out to create one. */
  illustration?: Illustration;
}) {
  const editing = Boolean(illustration);
  const ids = useId();
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<IllustrationInput, unknown, IllustrationValues>({
    resolver: zodResolver(illustrationSchema),
    mode: "onBlur",
    reValidateMode: "onChange",
    defaultValues: defaultsOf(illustration),
  });

  function onSubmit(values: IllustrationValues) {
    startTransition(async () => {
      const result = illustration
        ? await updateIllustration(illustration.id, values)
        : await createIllustration(values);

      if (result.status !== "success") {
        toast.error(result.message);
        return;
      }
      toast.success(editing ? "Illustration updated" : "Illustration added");
      onOpenChange(false);
      if (!editing) reset(defaultsOf());
      router.refresh();
    });
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (pending) return;
        onOpenChange(next);
        if (!next) reset(defaultsOf(illustration));
      }}
    >
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>
            {editing ? "Edit illustration" : "Add illustration"}
          </DialogTitle>
          <DialogDescription>
            Give it a name and paste the SVG code. It is saved and copied
            exactly as pasted.
          </DialogDescription>
        </DialogHeader>

        <form
          className="grid gap-4"
          onSubmit={handleSubmit(onSubmit)}
          noValidate
        >
          <div className="grid gap-2">
            <Label htmlFor={`${ids}-name`}>
              Name
              <span aria-hidden className="text-destructive">
                *
              </span>
            </Label>
            <Input
              id={`${ids}-name`}
              autoComplete="off"
              maxLength={ILLUSTRATION_LIMITS.nameMax}
              placeholder="e.g. Empty inbox"
              aria-invalid={Boolean(errors.name)}
              disabled={pending}
              {...register("name")}
            />
            <FieldError message={errors.name?.message} />
          </div>

          <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_12rem]">
            <div className="grid content-start gap-2">
              <div className="flex items-baseline justify-between gap-2">
                <Label htmlFor={`${ids}-svg`}>
                  SVG code
                  <span aria-hidden className="text-destructive">
                    *
                  </span>
                </Label>
                <CharCount
                  control={control}
                  name="svg"
                  max={ILLUSTRATION_LIMITS.svgMax}
                />
              </div>
              <Textarea
                id={`${ids}-svg`}
                rows={10}
                spellCheck={false}
                autoComplete="off"
                maxLength={ILLUSTRATION_LIMITS.svgMax}
                placeholder={
                  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">…</svg>'
                }
                aria-invalid={Boolean(errors.svg)}
                disabled={pending}
                className="max-h-72 font-mono text-xs"
                {...register("svg")}
              />
              <FieldError message={errors.svg?.message} />
            </div>

            <div className="grid content-start gap-2">
              <span className="text-sm font-medium">Preview</span>
              <SvgPreview control={control} />
            </div>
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
              {pending
                ? "Saving…"
                : editing
                  ? "Save changes"
                  : "Add illustration"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
