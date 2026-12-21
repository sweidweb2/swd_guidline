"use client";

import { BookOpenIcon, PencilIcon, RotateCwIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { useConceptResources } from "@/hooks/use-concept-resources";
import type { ConceptSummary } from "@/types/concept";

/** Modal with a concept's resources (loaded when it opens, then cached). */
export function ConceptResourcesDialog({
  concept,
  open,
  onOpenChange,
  onEdit,
}: {
  concept: ConceptSummary;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Edit mode only: shows an Edit button. */
  onEdit?: () => void;
}) {
  const state = useConceptResources(concept.id, concept.updatedAt);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[calc(100dvh-2rem)] flex-col gap-0 p-0 sm:max-w-2xl">
        <DialogHeader className="border-b px-4 py-4 pr-12 sm:px-6">
          <DialogTitle className="flex items-start gap-2 font-heading text-lg [overflow-wrap:anywhere] sm:text-xl">
            <span className="mt-0.5 inline-flex h-6 min-w-6 shrink-0 items-center justify-center rounded-md bg-primary/10 px-1.5 text-xs font-semibold text-primary tabular-nums">
              {concept.order}
            </span>
            {concept.name}
          </DialogTitle>
          <DialogDescription>Resources</DialogDescription>
        </DialogHeader>

        <div
          className="min-h-0 flex-1 overflow-y-auto px-4 py-5 sm:px-6"
          aria-busy={state.status === "loading"}
        >
          {state.status === "loading" ? (
            <div className="grid gap-3" aria-label="Loading resources">
              <Skeleton className="h-4 w-11/12" />
              <Skeleton className="h-4 w-9/12" />
              <Skeleton className="h-4 w-10/12" />
              <Skeleton className="h-4 w-7/12" />
            </div>
          ) : state.status === "error" ? (
            <div className="flex flex-col items-center gap-3 py-8 text-center">
              <p className="text-sm text-destructive">{state.message}</p>
              <Button
                type="button"
                variant="outline"
                onClick={state.retry}
                className="min-h-11 sm:min-h-8"
              >
                <RotateCwIcon />
                Try again
              </Button>
            </div>
          ) : state.data.resources ? (
            // Sanitized on the server when saved (sanitizeRichText).
            <div
              className="rich-text text-foreground"
              dangerouslySetInnerHTML={{ __html: state.data.resources }}
            />
          ) : (
            <div className="flex flex-col items-center gap-2 py-8 text-center">
              <BookOpenIcon className="size-7 text-muted-foreground" />
              <p className="text-sm text-muted-foreground">No resources yet.</p>
            </div>
          )}
        </div>

        {onEdit ? (
          <DialogFooter className="mx-0 mb-0 px-4 py-3 sm:px-6">
            <Button
              type="button"
              variant="outline"
              onClick={onEdit}
              className="min-h-11 w-full sm:min-h-8 sm:w-auto"
            >
              <PencilIcon />
              Edit concept
            </Button>
          </DialogFooter>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
