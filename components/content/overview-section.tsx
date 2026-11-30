import { ChevronDownIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";

import { StepLabel } from "./step-label";

/**
 * Step label + page title, with the rich-text description collapsible
 * under the title. `html` must already be sanitized.
 */
export function OverviewSection({
  step,
  accent,
  name,
  html,
  id,
  className,
}: {
  step: number;
  accent: string;
  name: string;
  html: string;
  id?: string;
  className?: string;
}) {
  const headingId = `${id ?? "overview"}-heading`;
  return (
    <section id={id} aria-labelledby={headingId} className={className}>
      <Collapsible defaultOpen>
        <StepLabel step={step} accent={accent} />
        <div className="mt-3 flex items-start justify-between gap-3">
          <h1
            id={headingId}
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
  );
}
