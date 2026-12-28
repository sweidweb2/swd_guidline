"use client";

import { useId } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "nextjs-toploader/app";
import { useForm, useWatch } from "react-hook-form";

import {
  createResourceConcept,
  updateResourceConcept,
} from "@/actions/resource-concepts";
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
import { Textarea } from "@/components/ui/textarea";
import { RESOURCE_CONCEPT_LIMITS } from "@/constants/resource-concepts";
import { useActionToast } from "@/hooks/use-action-toast";
import type { ResourceConcept } from "@/types/resource-concept";
import { resolveInspirationCategory } from "@/validations/inspiration";
import {
  resourceConceptFormSchema,
  type ResourceConceptFormInput,
  type ResourceConceptFormValues,
} from "@/validations/resource-concept";

/** Create a concept, or edit one. Mount it to open it. */
export function ResourceConceptFormDialog({
  concept,
  categories,
  defaultCategory = "",
  onClose,
}: {
  /** Set to edit; leave out to create. */
  concept?: ResourceConcept;
  categories: string[];
  defaultCategory?: string;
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
  } = useForm<ResourceConceptFormInput, unknown, ResourceConceptFormValues>({
    resolver: zodResolver(resourceConceptFormSchema),
    mode: "onBlur",
    reValidateMode: "onChange",
    defaultValues: {
      categoryKey: concept?.category ?? defaultCategory,
      customCategory: "",
      name: concept?.name ?? "",
      explanation: concept?.explanation ?? "",
      resources: concept?.resources ?? "",
    },
  });
  const categoryKey = useWatch({ control, name: "categoryKey" });
  const customCategory = useWatch({ control, name: "customCategory" });

  function onSubmit(values: ResourceConceptFormValues) {
    const input = {
      category: resolveInspirationCategory(
        values.categoryKey,
        values.customCategory,
      ),
      name: values.name,
      explanation: values.explanation,
      resources: values.resources,
    };
    run(
      () =>
        concept
          ? updateResourceConcept(concept.id, input, concept.updatedAt)
          : createResourceConcept(input),
      {
        success: concept ? "Concept saved" : "Concept added",
        onSuccess: () => {
          onClose();
          router.refresh();
        },
      },
    );
  }

  return (
    <Dialog open onOpenChange={(next) => !next && !pending && onClose()}>
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{concept ? "Edit concept" : "New concept"}</DialogTitle>
          <DialogDescription>
            Pick a category, explain the concept, and add any notes or links.
          </DialogDescription>
        </DialogHeader>
        <form
          className="grid gap-4"
          onSubmit={handleSubmit(onSubmit)}
          noValidate
        >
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
            placeholder="e.g. Architecture"
          />
          <div className="grid gap-2">
            <Label htmlFor={`${ids}-name`}>Name</Label>
            <Input
              id={`${ids}-name`}
              dir="auto"
              autoComplete="off"
              maxLength={RESOURCE_CONCEPT_LIMITS.nameMax}
              aria-invalid={Boolean(errors.name)}
              disabled={pending}
              {...register("name")}
            />
            <FieldError message={errors.name?.message} />
          </div>
          <div className="grid gap-2">
            <Label htmlFor={`${ids}-explanation`}>Explanation</Label>
            <Textarea
              id={`${ids}-explanation`}
              dir="auto"
              maxLength={RESOURCE_CONCEPT_LIMITS.explanationMax}
              aria-invalid={Boolean(errors.explanation)}
              disabled={pending}
              className="min-h-32"
              {...register("explanation")}
            />
            <FieldError message={errors.explanation?.message} />
          </div>
          <div className="grid gap-2">
            <Label htmlFor={`${ids}-resources`}>Resources (optional)</Label>
            <Textarea
              id={`${ids}-resources`}
              dir="auto"
              maxLength={RESOURCE_CONCEPT_LIMITS.resourcesMax}
              placeholder="Links, books, notes…"
              aria-invalid={Boolean(errors.resources)}
              disabled={pending}
              className="min-h-24"
              {...register("resources")}
            />
            <FieldError message={errors.resources?.message} />
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={pending}
              className="min-h-11 sm:min-h-8"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              loading={pending}
              className="min-h-11 sm:min-h-8"
            >
              {pending ? "Saving…" : concept ? "Save" : "Add concept"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
