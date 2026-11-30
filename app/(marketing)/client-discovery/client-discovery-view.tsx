import { ChevronDownIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { cn } from "@/lib/utils";

import { PhasesAccordion, type PhaseView } from "./phases-accordion";
import { SectionOutline, type OutlineItem } from "./section-outline";

export type { PhaseView };

/** Shared with the edit panel so both modes line up. */
export const PAGE_GRID = "lg:grid lg:grid-cols-[16rem_minmax(0,1fr)] lg:gap-12";

export const OVERVIEW_SECTION_ID = "overview";

type ClientDiscoveryViewProps = {
  name: string;
  /** Sanitized HTML. */
  html: string;
  phases: PhaseView[];
  /** Admin pages have the sticky Edit/Preview bar under the navbar. */
  withModeBar?: boolean;
};

/** What visitors see — also the admin's Preview mode. */
export function ClientDiscoveryView({
  name,
  html,
  phases,
  withModeBar = false,
}: ClientDiscoveryViewProps) {
  // navbar (57px) [+ mode bar (57px)] + breathing room
  const offset = withModeBar ? 130 : 73;
  const scrollMargin = withModeBar ? "scroll-mt-36" : "scroll-mt-20";

  const outline: OutlineItem[] = [
    { id: OVERVIEW_SECTION_ID, label: name },
    ...phases.map((phase) => ({
      id: phase.sectionId,
      label: phase.name,
      number: phase.orderNumber,
    })),
  ];

  return (
    <div className={cn("mt-6", PAGE_GRID)}>
      <aside className="hidden lg:block">
        <nav
          aria-label="On this page"
          className={cn(
            "sticky max-h-[calc(100vh-10rem)] overflow-y-auto pb-6",
            withModeBar ? "top-36" : "top-20",
          )}
        >
          <p className="mb-3 text-xs font-semibold tracking-[0.14em] text-muted-foreground uppercase">
            On this page
          </p>
          <SectionOutline items={outline} offset={offset} />
        </nav>
      </aside>

      <article className="min-w-0">
        {outline.length > 1 ? (
          <details className="group mb-6 rounded-xl border border-border/80 bg-card/60 lg:hidden">
            <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 px-4 text-sm font-medium text-foreground [&::-webkit-details-marker]:hidden">
              On this page
              <ChevronDownIcon className="size-4 text-muted-foreground transition-transform group-open:rotate-180" />
            </summary>
            <nav aria-label="On this page" className="px-4 pb-3">
              <SectionOutline items={outline} offset={offset} />
            </nav>
          </details>
        ) : null}

        <section
          id={OVERVIEW_SECTION_ID}
          aria-labelledby="overview-heading"
          className={scrollMargin}
        >
          <Collapsible defaultOpen>
            <p className="flex items-center gap-2 text-xs font-semibold tracking-[0.14em] text-[#2f7d92] uppercase dark:text-[#84c6d8]">
              <span
                aria-hidden
                className="h-px w-5 rounded-full bg-[#4FA8C0]"
              />
              Step 01
            </p>
            <div className="mt-3 flex items-start justify-between gap-3">
              <h1
                id="overview-heading"
                className="font-heading text-3xl font-semibold tracking-tight text-balance text-foreground sm:text-4xl"
              >
                {name}
              </h1>
              {html ? (
                <CollapsibleTrigger asChild>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label="Show or hide the overview"
                    title="Show or hide the overview"
                    className="mt-0.5 size-11 shrink-0 text-muted-foreground sm:mt-1.5 sm:size-9 [&[data-state=open]>svg]:rotate-180"
                  >
                    <ChevronDownIcon className="size-5 transition-transform duration-200" />
                  </Button>
                </CollapsibleTrigger>
              ) : null}
            </div>
            {html ? (
              <CollapsibleContent>
                <div
                  className="rich-text pt-6 text-muted-foreground sm:text-[1.05rem]"
                  dangerouslySetInnerHTML={{ __html: html }}
                />
              </CollapsibleContent>
            ) : null}
          </Collapsible>
        </section>

        {phases.length > 0 ? (
          <section aria-labelledby="phases-heading" className="mt-10 sm:mt-12">
            <div className="mb-4 flex items-baseline justify-between gap-3">
              <h2
                id="phases-heading"
                className="font-heading text-xl font-semibold tracking-tight text-foreground sm:text-2xl"
              >
                Phases
              </h2>
              <span className="text-sm text-muted-foreground">
                {phases.length} {phases.length === 1 ? "phase" : "phases"}
              </span>
            </div>
            <PhasesAccordion phases={phases} scrollMarginClass={scrollMargin} />
          </section>
        ) : null}
      </article>
    </div>
  );
}
