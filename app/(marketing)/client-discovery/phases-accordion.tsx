"use client";

import { useEffect, useState } from "react";

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { cn } from "@/lib/utils";

import { PhaseNumber } from "./phase-number";
import { OPEN_SECTION_EVENT } from "./section-outline";

export type PhaseView = {
  /** Section element id (also the accordion value). */
  sectionId: string;
  name: string;
  orderNumber: number;
  /** Sanitized HTML. */
  html: string;
};

/** Visitor phases: smooth collapsible sections; outline jumps open them. */
export function PhasesAccordion({
  phases,
  scrollMarginClass,
}: {
  phases: PhaseView[];
  scrollMarginClass: string;
}) {
  const [open, setOpen] = useState<string[]>(() =>
    phases.length ? [phases[0].sectionId] : [],
  );

  useEffect(() => {
    const openSection = (id: string) => {
      if (!phases.some((p) => p.sectionId === id)) return;
      setOpen((prev) => (prev.includes(id) ? prev : [...prev, id]));
    };
    const onOpen = (event: Event) =>
      openSection((event as CustomEvent<string>).detail);

    // Deep link: /client-discovery#phase-… opens that phase.
    const hash = decodeURIComponent(window.location.hash.slice(1));
    if (hash) openSection(hash);

    window.addEventListener(OPEN_SECTION_EVENT, onOpen);
    return () => window.removeEventListener(OPEN_SECTION_EVENT, onOpen);
  }, [phases]);

  return (
    <Accordion
      type="multiple"
      value={open}
      onValueChange={setOpen}
      className="grid gap-3"
    >
      {phases.map((phase) => (
        <AccordionItem
          key={phase.sectionId}
          id={phase.sectionId}
          value={phase.sectionId}
          className={cn(
            "overflow-hidden rounded-xl border border-border/80 bg-card/80 last:border-b dark:border-white/[0.08] dark:bg-[#1a1a1a]",
            scrollMarginClass,
          )}
        >
          <AccordionTrigger className="min-h-14 items-center gap-3 px-4 py-3 text-base hover:no-underline sm:px-5 [&>svg]:size-5">
            <span className="flex min-w-0 items-center gap-3">
              <PhaseNumber value={phase.orderNumber} />
              <span className="min-w-0 font-semibold text-foreground">
                {phase.name}
              </span>
            </span>
          </AccordionTrigger>
          <AccordionContent className="px-4 pb-5 sm:px-5 sm:pl-[4.25rem]">
            {phase.html ? (
              <div
                className="rich-text text-muted-foreground"
                dangerouslySetInnerHTML={{ __html: phase.html }}
              />
            ) : (
              <p className="text-muted-foreground italic">No details yet.</p>
            )}
          </AccordionContent>
        </AccordionItem>
      ))}
    </Accordion>
  );
}
