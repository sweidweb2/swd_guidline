"use client";

import { useId } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "nextjs-toploader/app";
import { useForm, useWatch } from "react-hook-form";

import { updateDocument } from "@/actions/documents";
import { DocumentCategoryFields } from "@/components/documents/document-category-fields";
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
import { DOCUMENT_LIMITS } from "@/constants/documents";
import { useActionToast } from "@/hooks/use-action-toast";
import type { DocumentResource } from "@/types/document";
import {
  documentEditFormSchema,
  type DocumentEditFormInput,
  type DocumentEditFormValues,
} from "@/validations/document";
import { resolveInspirationCategory } from "@/validations/inspiration";

/** Rename a document or move it to another category. Mount it to open it. */
export function DocumentEditDialog({
  document: doc,
  categories,
  onClose,
}: {
  document: DocumentResource;
  categories: string[];
  onClose: () => void;
}) {
  const ids = useId();
  const router = useRouter();
  const { pending, run } = useActionToast();
  const {
    register,
    control,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<DocumentEditFormInput, unknown, DocumentEditFormValues>({
    resolver: zodResolver(documentEditFormSchema),
    mode: "onBlur",
    reValidateMode: "onChange",
    defaultValues: {
      name: doc.name,
      categoryKey: doc.category,
      customCategory: "",
    },
  });
  const categoryKey = useWatch({ control, name: "categoryKey" });
  const customCategory = useWatch({ control, name: "customCategory" });

  function onSubmit(values: DocumentEditFormValues) {
    run(
      () =>
        updateDocument(doc.id, {
          name: values.name,
          category: resolveInspirationCategory(
            values.categoryKey,
            values.customCategory,
          ),
        }),
      {
        success: "Document updated",
        onSuccess: () => {
          onClose();
          router.refresh();
        },
      },
    );
  }

  return (
    <Dialog open onOpenChange={(next) => !next && !pending && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Edit document</DialogTitle>
          <DialogDescription>
            The name is also used when the file is downloaded.
          </DialogDescription>
        </DialogHeader>
        <form
          className="grid gap-4"
          onSubmit={handleSubmit(onSubmit)}
          noValidate
        >
          <div className="grid gap-2">
            <Label htmlFor={`${ids}-name`}>Name</Label>
            <Input
              id={`${ids}-name`}
              dir="auto"
              autoComplete="off"
              maxLength={DOCUMENT_LIMITS.nameMax}
              aria-invalid={Boolean(errors.name)}
              disabled={pending}
              {...register("name")}
            />
            <FieldError message={errors.name?.message} />
          </div>
          <DocumentCategoryFields
            id={ids}
            categories={categories}
            value={categoryKey}
            onChange={(v) =>
              setValue("categoryKey", v, { shouldValidate: true })
            }
            customValue={customCategory ?? ""}
            onCustomChange={(v) =>
              setValue("customCategory", v, { shouldValidate: true })
            }
            errors={{
              categoryKey: errors.categoryKey?.message,
              customCategory: errors.customCategory?.message,
            }}
            disabled={pending}
          />
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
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
