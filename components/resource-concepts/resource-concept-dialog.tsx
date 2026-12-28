"use client";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { splitLinks } from "@/lib/text/links";
import type { ResourceConcept } from "@/types/resource-concept";

/** Plain text with its line breaks; http(s) links are clickable. */
function LinkedText({ text }: { text: string }) {
  return (
    <p
      dir="auto"
      className="text-sm leading-relaxed [overflow-wrap:anywhere] whitespace-pre-wrap text-foreground sm:text-base"
    >
      {splitLinks(text).map((part, i) =>
        part.href ? (
          <a
            key={i}
            href={part.href}
            target="_blank"
            rel="noopener noreferrer"
            className="text-primary underline underline-offset-4"
          >
            {part.text}
          </a>
        ) : (
          part.text
        ),
      )}
    </p>
  );
}

/** A concept in full. Mount it to open it. */
export function ResourceConceptDialog({
  concept,
  onClose,
}: {
  concept: ResourceConcept;
  onClose: () => void;
}) {
  return (
    <Dialog open onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="flex max-h-[calc(100dvh-2rem)] flex-col gap-0 p-0 sm:max-w-2xl">
        <DialogHeader className="border-b px-4 py-4 pr-12 sm:px-6">
          <DialogTitle
            dir="auto"
            className="font-heading text-lg [overflow-wrap:anywhere] sm:text-xl"
          >
            {concept.name}
          </DialogTitle>
          <DialogDescription>{concept.category}</DialogDescription>
        </DialogHeader>
        <div className="grid min-h-0 flex-1 gap-6 overflow-y-auto px-4 py-5 sm:px-6">
          <section className="grid gap-2">
            <h3 className="text-sm font-semibold text-muted-foreground">
              Explanation
            </h3>
            <LinkedText text={concept.explanation} />
          </section>
          {concept.resources ? (
            <section className="grid gap-2">
              <h3 className="text-sm font-semibold text-muted-foreground">
                Resources
              </h3>
              <LinkedText text={concept.resources} />
            </section>
          ) : null}
        </div>
      </DialogContent>
    </Dialog>
  );
}
