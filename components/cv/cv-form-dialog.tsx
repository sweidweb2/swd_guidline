"use client";

import { useId } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "nextjs-toploader/app";
import { useForm } from "react-hook-form";

import { createCv, updateCv } from "@/actions/cv";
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
import { CV_LIMITS } from "@/constants/cv";
import { cvPath } from "@/constants/routes";
import { useActionToast } from "@/hooks/use-action-toast";
import type { Cv } from "@/types/cv";
import {
  cvFormSchema,
  type CvFormInput,
  type CvFormValues,
} from "@/validations/cv";

function defaultsOf(cv?: Cv): CvFormInput {
  return {
    name: cv?.name ?? "",
    jobTitle: cv?.jobTitle ?? "",
    email: cv?.email ?? "",
    phone: cv?.phone ?? "",
    address: cv?.address ?? "",
    linkedinUrl: cv?.linkedinUrl ?? "",
  };
}

/** Create a CV (then open it) or edit its personal details. */
export function CvFormDialog({
  open,
  onOpenChange,
  cv,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  cv?: Cv;
}) {
  const editing = Boolean(cv);
  const ids = useId();
  const router = useRouter();
  const { pending, run } = useActionToast();
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<CvFormInput, unknown, CvFormValues>({
    resolver: zodResolver(cvFormSchema),
    mode: "onBlur",
    reValidateMode: "onChange",
    defaultValues: defaultsOf(cv),
  });

  function onSubmit(values: CvFormValues) {
    if (cv) {
      run(() => updateCv(cv.id, values), {
        success: "Details saved",
        onSuccess: () => {
          onOpenChange(false);
          router.refresh();
        },
      });
      return;
    }
    run(() => createCv(values), {
      success: "CV created",
      onSuccess: (result) => {
        onOpenChange(false);
        reset(defaultsOf());
        router.push(cvPath(result.id));
      },
    });
  }

  const field = (
    name: keyof CvFormInput,
    label: string,
    props: React.ComponentProps<typeof Input>,
    required = false,
  ) => {
    const id = `${ids}-${name}`;
    const error = errors[name]?.message;
    return (
      <div className="grid gap-2">
        <Label htmlFor={id}>
          {label}
          {required ? (
            <span aria-hidden className="text-destructive">
              *
            </span>
          ) : null}
        </Label>
        <Input
          id={id}
          autoComplete="off"
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : undefined}
          disabled={pending}
          {...props}
          {...register(name)}
        />
        <FieldError id={`${id}-error`} message={error} />
      </div>
    );
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (pending) return;
        onOpenChange(next);
        if (!next) reset(defaultsOf(cv));
      }}
    >
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{editing ? "Edit details" : "Create CV"}</DialogTitle>
          <DialogDescription>
            Only the name is required. You can add sections after creating it.
          </DialogDescription>
        </DialogHeader>
        <form
          className="grid gap-4"
          onSubmit={handleSubmit(onSubmit)}
          noValidate
        >
          {field(
            "name",
            "Name",
            { maxLength: CV_LIMITS.nameMax, placeholder: "e.g. Ali Sweid" },
            true,
          )}
          {field("jobTitle", "Job title", {
            maxLength: CV_LIMITS.jobTitleMax,
            placeholder: "e.g. Full-stack web developer",
          })}
          <div className="grid gap-4 sm:grid-cols-2">
            {field("email", "Email", {
              type: "email",
              inputMode: "email",
              maxLength: CV_LIMITS.emailMax,
              placeholder: "you@example.com",
            })}
            {field("phone", "Phone", {
              type: "tel",
              inputMode: "tel",
              maxLength: CV_LIMITS.phoneMax,
              placeholder: "+961 70 123 456",
            })}
          </div>
          {field("address", "Address", {
            maxLength: CV_LIMITS.addressMax,
            placeholder: "City, Country",
          })}
          {field("linkedinUrl", "LinkedIn link", {
            type: "url",
            inputMode: "url",
            maxLength: CV_LIMITS.linkedinUrlMax,
            placeholder: "linkedin.com/in/your-name",
          })}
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
                ? editing
                  ? "Saving…"
                  : "Creating…"
                : editing
                  ? "Save details"
                  : "Create CV"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
