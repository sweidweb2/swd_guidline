"use client";

import { useEffect, useState, useTransition } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { PlusIcon } from "lucide-react";
import { useRouter } from "nextjs-toploader/app";
import { useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";

import { createScopeDefinitionDoc } from "@/actions/scope-definition";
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
import { Textarea } from "@/components/ui/textarea";
import { scopeDefinitionDocPath } from "@/constants/routes";
import { DOC_LIMITS } from "@/constants/scope-definition";
import {
  createDocSchema,
  type CreateDocInput,
  type CreateDocValues,
} from "@/validations/scope-definition";

import { ADD_DOC_EVENT } from "./config";

const EMPTY: CreateDocInput = { coverName: "", coverDescription: "", name: "" };

/**
 * "Add document": cover name, cover description and name. On success it
 * opens the new doc's page to write the description and body.
 */
export function AddDocDialog({ disabled }: { disabled?: boolean }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<CreateDocInput, unknown, CreateDocValues>({
    resolver: zodResolver(createDocSchema),
    mode: "onBlur",
    reValidateMode: "onChange",
    defaultValues: EMPTY,
  });
  const coverDescription = useWatch({ control, name: "coverDescription" });

  // The sticky admin bar's "Add document" opens this dialog.
  useEffect(() => {
    const onOpen = () => setOpen(true);
    window.addEventListener(ADD_DOC_EVENT, onOpen);
    return () => window.removeEventListener(ADD_DOC_EVENT, onOpen);
  }, []);

  function onSubmit(values: CreateDocValues) {
    startTransition(async () => {
      const result = await createScopeDefinitionDoc(values);
      if (result.status !== "success") {
        toast.error(result.message);
        return;
      }
      toast.success("Document created — now write its content");
      setOpen(false);
      reset(EMPTY);
      router.push(scopeDefinitionDocPath(result.id));
    });
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) reset(EMPTY);
      }}
    >
      <DialogTrigger asChild>
        <Button
          type="button"
          variant="outline"
          disabled={disabled}
          className="min-h-11 w-full sm:min-h-9 sm:w-auto"
        >
          <PlusIcon />
          Add document
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Add document</DialogTitle>
          <DialogDescription>
            The cover is the card on this page. You&apos;ll write the
            description and body on the document&apos;s own page next.
          </DialogDescription>
        </DialogHeader>
        <form
          className="grid gap-4"
          onSubmit={handleSubmit(onSubmit)}
          noValidate
        >
          <Field
            id="new-doc-cover-name"
            label="Cover name"
            error={errors.coverName?.message}
          >
            <Input
              id="new-doc-cover-name"
              autoComplete="off"
              maxLength={DOC_LIMITS.coverNameMax}
              placeholder="e.g. Scope checklist"
              aria-invalid={Boolean(errors.coverName)}
              disabled={pending}
              {...register("coverName")}
            />
          </Field>
          <Field
            id="new-doc-cover-description"
            label="Cover description"
            hint={`${coverDescription?.length ?? 0} / ${DOC_LIMITS.coverDescriptionMax}`}
            error={errors.coverDescription?.message}
          >
            <Textarea
              id="new-doc-cover-description"
              rows={3}
              maxLength={DOC_LIMITS.coverDescriptionMax}
              placeholder="A short summary shown on the card (optional)"
              aria-invalid={Boolean(errors.coverDescription)}
              disabled={pending}
              {...register("coverDescription")}
            />
          </Field>
          <Field id="new-doc-name" label="Name" error={errors.name?.message}>
            <Input
              id="new-doc-name"
              autoComplete="off"
              maxLength={DOC_LIMITS.nameMax}
              placeholder="Title shown on the document's page"
              aria-invalid={Boolean(errors.name)}
              disabled={pending}
              {...register("name")}
            />
          </Field>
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
              {pending ? "Creating…" : "Create document"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function Field({
  id,
  label,
  hint,
  error,
  children,
}: {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="grid gap-2">
      <div className="flex items-baseline justify-between gap-2">
        <Label htmlFor={id}>{label}</Label>
        {hint ? (
          <span className="text-xs text-muted-foreground tabular-nums">
            {hint}
          </span>
        ) : null}
      </div>
      {children}
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
    </div>
  );
}
