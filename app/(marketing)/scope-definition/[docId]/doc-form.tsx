"use client";

import { useTransition } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Trash2Icon } from "lucide-react";
import { useRouter } from "nextjs-toploader/app";
import { Controller, useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";

import {
  deleteScopeDefinitionDoc,
  updateScopeDefinitionDoc,
} from "@/actions/scope-definition";
import { RichTextEditor } from "@/components/rich-text/rich-text-editor";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ROUTES } from "@/constants/routes";
import { DOC_LIMITS } from "@/constants/scope-definition";
import type { ScopeDefinitionDoc } from "@/types/scope-definition";
import {
  docSchema,
  type DocFormInput,
  type DocFormValues,
} from "@/validations/scope-definition";

/** Edit every field of a doc: cover (card) + page content. */
export function DocForm({ doc }: { doc: ScopeDefinitionDoc }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors, isDirty },
  } = useForm<DocFormInput, unknown, DocFormValues>({
    resolver: zodResolver(docSchema),
    mode: "onBlur",
    reValidateMode: "onChange",
    defaultValues: {
      coverName: doc.coverName,
      coverDescription: doc.coverDescription,
      name: doc.name,
      description: doc.description,
      body: doc.body,
    },
  });
  const coverDescription = useWatch({ control, name: "coverDescription" });

  function onSubmit(values: DocFormValues) {
    startTransition(async () => {
      const result = await updateScopeDefinitionDoc({ ...values, id: doc.id });
      if (result.status !== "success") {
        toast.error(result.message);
        return;
      }
      reset({
        ...values,
        description: result.description,
        body: result.body,
      });
      toast.success("Document saved");
    });
  }

  function onDelete() {
    startTransition(async () => {
      const result = await deleteScopeDefinitionDoc({ id: doc.id });
      if (result.status !== "success") {
        toast.error(result.message);
        return;
      }
      toast.success("Document deleted");
      router.push(ROUTES.scopeDefinition);
    });
  }

  return (
    <form
      className="mt-6 grid gap-8"
      onSubmit={handleSubmit(onSubmit)}
      noValidate
    >
      <FormSection
        title="Cover"
        description="The card shown on the Scope definition page."
        dirty={isDirty}
      >
        <Field
          id="doc-cover-name"
          label="Cover name"
          error={errors.coverName?.message}
        >
          <Input
            id="doc-cover-name"
            autoComplete="off"
            maxLength={DOC_LIMITS.coverNameMax}
            aria-invalid={Boolean(errors.coverName)}
            disabled={pending}
            className="h-11 sm:h-9"
            {...register("coverName")}
          />
        </Field>
        <Field
          id="doc-cover-description"
          label="Cover description"
          hint={`${coverDescription?.length ?? 0} / ${DOC_LIMITS.coverDescriptionMax}`}
          error={errors.coverDescription?.message}
        >
          <Textarea
            id="doc-cover-description"
            rows={3}
            maxLength={DOC_LIMITS.coverDescriptionMax}
            aria-invalid={Boolean(errors.coverDescription)}
            disabled={pending}
            {...register("coverDescription")}
          />
        </Field>
      </FormSection>

      <FormSection
        title="Document"
        description="What readers see on this page."
      >
        <Field id="doc-name" label="Name" error={errors.name?.message}>
          <Input
            id="doc-name"
            autoComplete="off"
            maxLength={DOC_LIMITS.nameMax}
            aria-invalid={Boolean(errors.name)}
            disabled={pending}
            className="h-12 text-lg font-semibold sm:h-11"
            {...register("name")}
          />
        </Field>
        <Field
          labelId="doc-description-label"
          label="Description"
          error={errors.description?.message}
        >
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
                aria-labelledby="doc-description-label"
              />
            )}
          />
        </Field>
        <Field
          labelId="doc-body-label"
          label="Body"
          error={errors.body?.message}
        >
          <Controller
            control={control}
            name="body"
            render={({ field }) => (
              <RichTextEditor
                value={field.value}
                onChange={field.onChange}
                onBlur={field.onBlur}
                disabled={pending}
                invalid={Boolean(errors.body)}
                aria-labelledby="doc-body-label"
                contentClassName="[&_.ProseMirror]:min-h-[22rem]"
              />
            )}
          />
        </Field>
      </FormSection>

      <div className="flex flex-col-reverse gap-3 border-t border-border/70 pt-5 sm:flex-row sm:items-center sm:justify-between">
        <DeleteDocButton
          name={doc.name}
          disabled={pending}
          onConfirm={onDelete}
        />
        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center">
          {isDirty && !pending ? (
            <p className="text-sm text-muted-foreground">
              You have unsaved changes
            </p>
          ) : null}
          <Button
            type="submit"
            disabled={pending || !isDirty}
            className="min-h-11 w-full sm:min-h-9 sm:w-auto sm:px-5"
          >
            {pending ? "Saving…" : "Save document"}
          </Button>
        </div>
      </div>
    </form>
  );
}

function FormSection({
  title,
  description,
  dirty,
  children,
}: {
  title: string;
  description: string;
  dirty?: boolean;
  children: React.ReactNode;
}) {
  return (
    <fieldset className="grid gap-5">
      <legend className="mb-4">
        <span className="flex items-center gap-2 font-heading text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
          {title}
          {dirty ? (
            <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-xs font-medium text-amber-700 dark:text-amber-300">
              Unsaved
            </span>
          ) : null}
        </span>
        <span className="mt-1 block text-sm text-muted-foreground">
          {description}
        </span>
      </legend>
      {children}
    </fieldset>
  );
}

function Field({
  id,
  labelId,
  label,
  hint,
  error,
  children,
}: {
  id?: string;
  labelId?: string;
  label: string;
  hint?: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="grid gap-2">
      <div className="flex items-baseline justify-between gap-2">
        <Label htmlFor={id} id={labelId}>
          {label}
        </Label>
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

function DeleteDocButton({
  name,
  disabled,
  onConfirm,
}: {
  name: string;
  disabled: boolean;
  onConfirm: () => void;
}) {
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button
          type="button"
          variant="destructive"
          disabled={disabled}
          className="min-h-11 w-full sm:min-h-9 sm:w-auto"
        >
          <Trash2Icon />
          Delete document
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete this document?</AlertDialogTitle>
          <AlertDialogDescription>
            &ldquo;{name}&rdquo; and its cover will be removed. This can&apos;t
            be undone.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction
            onClick={onConfirm}
            className="bg-destructive text-white hover:bg-destructive/90"
          >
            Delete
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
