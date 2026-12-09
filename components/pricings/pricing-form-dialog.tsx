"use client";

import { useId, useTransition } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "nextjs-toploader/app";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { createPricing, updatePricing } from "@/actions/pricings";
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
import { PRICING_CURRENCY, PRICING_LIMITS } from "@/constants/pricings";
import type { MyPricing } from "@/types/my-pricing";
import {
  pricingFormSchema,
  type PricingFormInput,
  type PricingFormValues,
} from "@/validations/my-pricing";

function defaultsOf(pricing?: MyPricing): PricingFormInput {
  return {
    projectName: pricing?.projectName ?? "",
    totalAmount: pricing ? pricing.totalAmount.toFixed(2) : "",
    hourPrice:
      pricing?.hourPrice !== null && pricing?.hourPrice !== undefined
        ? pricing.hourPrice.toFixed(2)
        : "",
  };
}

/** Create or edit a pricing (project name + total amount). */
export function PricingFormDialog({
  open,
  onOpenChange,
  pricing,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  pricing?: MyPricing;
}) {
  const editing = Boolean(pricing);
  const ids = useId();
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<PricingFormInput, unknown, PricingFormValues>({
    resolver: zodResolver(pricingFormSchema),
    mode: "onBlur",
    reValidateMode: "onChange",
    defaultValues: defaultsOf(pricing),
  });

  function onSubmit(values: PricingFormValues) {
    startTransition(async () => {
      const result = pricing
        ? await updatePricing(pricing.id, values)
        : await createPricing(values);
      if (result.status !== "success") {
        toast.error(result.message);
        return;
      }
      toast.success(editing ? "Pricing saved" : "Pricing created");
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
        if (!next) reset(defaultsOf(pricing));
      }}
    >
      <DialogContent className="sm:max-w-md">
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
            {errors.projectName ? (
              <p className="text-sm text-destructive">
                {errors.projectName.message}
              </p>
            ) : null}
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
            {errors.totalAmount ? (
              <p className="text-sm text-destructive">
                {errors.totalAmount.message}
              </p>
            ) : null}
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
            {errors.hourPrice ? (
              <p className="text-sm text-destructive">
                {errors.hourPrice.message}
              </p>
            ) : null}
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
            <Button type="submit" disabled={pending}>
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
