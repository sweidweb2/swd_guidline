import { OverviewSection } from "@/components/content/overview-section";
import { cn } from "@/lib/utils";

import { CLIENT_DISCOVERY_ACCENT } from "./accent";
import { PhasesAccordion, type PhaseView } from "./phases-accordion";
import { OutlineMobile, OutlineSidebar } from "./outline-nav";
import type { OutlineItem } from "./section-outline";

export type { PhaseView };

/** Shared with the edit panel so both modes line up. */
export const PAGE_GRID = "lg:grid lg:grid-cols-[16rem_minmax(0,1fr)] lg:gap-12";

export const OVERVIEW_SECTION_ID = "overview";

/** Sticky chrome above content: navbar (57px) [+ mode bar (57px)] + room. */
export function outlineOffset(withModeBar: boolean) {
  return withModeBar ? 130 : 73;
}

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
  const offset = outlineOffset(withModeBar);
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
      <OutlineSidebar
        items={outline}
        offset={offset}
        withModeBar={withModeBar}
      />

      <article className="min-w-0">
        <OutlineMobile items={outline} offset={offset} />

        <OverviewSection
          id={OVERVIEW_SECTION_ID}
          step={1}
          accent={CLIENT_DISCOVERY_ACCENT}
          name={name}
          html={html}
          className={scrollMargin}
        />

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
