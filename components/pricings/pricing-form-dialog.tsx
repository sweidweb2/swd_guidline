"use client";

import Link from "next/link";
import { useId, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "nextjs-toploader/app";
import { Controller, useForm } from "react-hook-form";

import {
  createPricing,
  createPricingCoverUpload,
  discardPricingCover,
  updatePricing,
} from "@/actions/pricings";
import { FieldError } from "@/components/forms/field-error";
import { CoverImageField } from "@/components/forms/cover-image-field";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { PRICING_COVER_LIMITS } from "@/constants/pricing-covers";
import { PRICING_FILES_BUCKET } from "@/constants/pricing-files";
import { PRICING_CURRENCY, PRICING_LIMITS } from "@/constants/pricings";
import { publicPath } from "@/constants/routes";
import { useActionToast } from "@/hooks/use-action-toast";
import { coverStateOf, saveWithCover } from "@/lib/storage/cover-upload";
import type { MyPricing } from "@/types/my-pricing";
import type { CoverState } from "@/types/cover";
import type { FreelanceProjectOption } from "@/types/freelance-project";
import {
  pricingFormSchema,
  pricingWithProjectSchema,
  type PricingFormInput,
  type PricingFormValues,
} from "@/validations/my-pricing";

function defaultsOf(
  pricing?: MyPricing,
  project?: FreelanceProjectOption,
): PricingFormInput {
  return {
    projectName:
      pricing?.projectName ??
      project?.name.slice(0, PRICING_LIMITS.projectNameMax) ??
      "",
    totalAmount: pricing ? pricing.totalAmount.toFixed(2) : "",
    hourPrice:
      pricing?.hourPrice !== null && pricing?.hourPrice !== undefined
        ? pricing.hourPrice.toFixed(2)
        : "",
    freelanceProjectId: pricing?.freelanceProject?.id ?? project?.id ?? "",
  };
}

/**
 * Create or edit a pricing (its freelance project, name, amounts, optional
 * cover). A new pricing needs a project; an older one without a project can
 * still be saved, and connected by picking one.
 */
export function PricingFormDialog({
  open,
  onOpenChange,
  pricing,
  projects,
  initialProject,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  pricing?: MyPricing;
  /** Freelance projects to pick from. */
  projects: FreelanceProjectOption[];
  /** Create only: the project to start with (must be in `projects`). */
  initialProject?: FreelanceProjectOption;
}) {
  const editing = Boolean(pricing);
  const projectRequired = !pricing || pricing.freelanceProject !== null;
  const ids = useId();
  const router = useRouter();
  const { pending, run } = useActionToast();
  const [cover, setCover] = useState<CoverState>(() =>
    coverStateOf(pricing?.coverImage, pricing?.coverUrl),
  );
  const [optimizing, setOptimizing] = useState(false);
  const {
    register,
    control,
    handleSubmit,
    reset,
    getValues,
    setValue,
    formState: { errors },
  } = useForm<PricingFormInput, unknown, PricingFormValues>({
    resolver: zodResolver(
      projectRequired ? pricingWithProjectSchema : pricingFormSchema,
    ),
    mode: "onBlur",
    reValidateMode: "onChange",
    defaultValues: defaultsOf(pricing, initialProject),
  });

  function onSubmit(values: PricingFormValues) {
    run(
      () =>
        saveWithCover({
          cover,
          bucket: PRICING_FILES_BUCKET,
          createUpload: createPricingCoverUpload,
          save: (coverPath) =>
            pricing
              ? updatePricing(pricing.id, values, coverPath)
              : createPricing(values, coverPath),
          discard: discardPricingCover,
        }),
      {
        success: editing ? "Pricing saved" : "Pricing created",
        onSuccess: () => {
          onOpenChange(false);
          if (!editing) {
            reset(defaultsOf(undefined, initialProject));
            setCover({ kind: "none" });
          }
          router.refresh();
        },
      },
    );
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (pending) return;
        onOpenChange(next);
        if (!next) {
          reset(defaultsOf(pricing, initialProject));
          setCover(coverStateOf(pricing?.coverImage, pricing?.coverUrl));
        }
      }}
    >
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle>
            {editing ? "Edit pricing" : "Create pricing"}
          </DialogTitle>
          <DialogDescription>
            Only you can see your pricings. Amounts are in {PRICING_CURRENCY}.
          </DialogDescription>
        </DialogHeader>
        <form
          className="grid gap-4"
          onSubmit={handleSubmit(onSubmit)}
          noValidate
        >
          <div className="grid gap-2">
            <Label htmlFor={`${ids}-project`}>
              Freelance project
              {projectRequired ? (
                <span aria-hidden className="text-destructive">
                  *
                </span>
              ) : null}
            </Label>
            {projects.length === 0 ? (
              <p className="rounded-lg border border-dashed px-3 py-2.5 text-sm text-muted-foreground">
                No freelance projects yet.{" "}
                <Link
                  href={publicPath("projects")}
                  className="font-medium text-link underline-offset-4 hover:underline"
                >
                  Add one on Projects
                </Link>{" "}
                first.
              </p>
            ) : (
              <Controller
                control={control}
                name="freelanceProjectId"
                render={({ field }) => (
                  <Select
                    value={field.value ?? ""}
                    onValueChange={(value) => {
                      field.onChange(value);
                      // A new pricing starts with the project's name.
                      if (!getValues("projectName").trim()) {
                        const picked = projects.find((p) => p.id === value);
                        if (picked) {
                          setValue(
                            "projectName",
                            picked.name.slice(0, PRICING_LIMITS.projectNameMax),
                            { shouldValidate: true },
                          );
                        }
                      }
                    }}
                    disabled={pending}
                  >
                    <SelectTrigger
                      id={`${ids}-project`}
                      aria-invalid={Boolean(errors.freelanceProjectId)}
                      aria-describedby={
                        projectRequired ? undefined : `${ids}-project-hint`
                      }
                      className="h-10 w-full *:data-[slot=select-value]:min-w-0 sm:h-9"
                      onBlur={field.onBlur}
                    >
                      <SelectValue placeholder="Pick a project" />
                    </SelectTrigger>
                    <SelectContent
                      position="popper"
                      align="start"
                      className="max-h-80"
                    >
                      {projects.map((project) => (
                        <SelectItem key={project.id} value={project.id}>
                          <span className="truncate">
                            {project.name}
                            <span className="text-muted-foreground">
                              {" "}
                              · {project.clientName}
                            </span>
                          </span>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
            )}
            {!projectRequired ? (
              <p
                id={`${ids}-project-hint`}
                className="text-xs text-amber-700 dark:text-amber-300"
              >
                This pricing isn&apos;t connected to a project yet. Pick one to
                connect it.
              </p>
            ) : null}
            <FieldError message={errors.freelanceProjectId?.message} />
          </div>

          <div className="grid gap-2">
            <Label htmlFor={`${ids}-name`}>
              Project name
              <span aria-hidden className="text-destructive">
                *
              </span>
            </Label>
            <Input
              id={`${ids}-name`}
              autoComplete="off"
              maxLength={PRICING_LIMITS.projectNameMax}
              placeholder="e.g. Cedar Clinic website"
              aria-invalid={Boolean(errors.projectName)}
              disabled={pending}
              {...register("projectName")}
            />
            <FieldError message={errors.projectName?.message} />
          </div>

          <div className="grid gap-2">
            <Label htmlFor={`${ids}-amount`}>
              Total amount
              <span aria-hidden className="text-destructive">
                *
              </span>
            </Label>
            <div className="relative">
              <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-sm text-muted-foreground">
                $
              </span>
              <Input
                id={`${ids}-amount`}
                inputMode="decimal"
                autoComplete="off"
                maxLength={16}
                placeholder="2,500.00"
                aria-invalid={Boolean(errors.totalAmount)}
                aria-describedby={`${ids}-amount-hint`}
                disabled={pending}
                className="pl-7 tabular-nums"
                {...register("totalAmount")}
              />
            </div>
            <p
              id={`${ids}-amount-hint`}
              className="text-xs text-muted-foreground"
            >
              0 to {PRICING_LIMITS.amountMax.toLocaleString("en-US")}, up to 2
              decimals.
            </p>
            <FieldError message={errors.totalAmount?.message} />
          </div>

          <div className="grid gap-2">
            <Label htmlFor={`${ids}-hour`}>Hour price</Label>
            <div className="relative">
              <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-sm text-muted-foreground">
                $
              </span>
              <Input
                id={`${ids}-hour`}
                inputMode="decimal"
                autoComplete="off"
                maxLength={12}
                placeholder="25.00"
                aria-invalid={Boolean(errors.hourPrice)}
                aria-describedby={`${ids}-hour-hint`}
                disabled={pending}
                className="pr-16 pl-7 tabular-nums"
                {...register("hourPrice")}
              />
              <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-sm text-muted-foreground">
                / hour
              </span>
            </div>
            <p
              id={`${ids}-hour-hint`}
              className="text-xs text-muted-foreground"
            >
              Optional · up to{" "}
              {PRICING_LIMITS.hourPriceMax.toLocaleString("en-US")}.
            </p>
            <FieldError message={errors.hourPrice?.message} />
          </div>

          <div className="grid gap-2">
            <Label htmlFor={`${ids}-cover`}>Cover image</Label>
            <CoverImageField
              limits={PRICING_COVER_LIMITS}
              id={`${ids}-cover`}
              value={cover}
              onChange={setCover}
              disabled={pending}
              onBusyChange={setOptimizing}
            />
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
            <Button
              type="submit"
              loading={pending}
              disabled={optimizing || (!editing && projects.length === 0)}
            >
              {pending
                ? editing
                  ? "Saving…"
                  : "Creating…"
                : editing
                  ? "Save pricing"
                  : "Create pricing"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
