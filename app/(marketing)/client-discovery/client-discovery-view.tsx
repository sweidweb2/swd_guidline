import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

export type PhaseView = {
  id: string;
  name: string;
  orderNumber: number;
  /** Sanitized HTML. */
  html: string;
};

type ClientDiscoveryViewProps = {
  name: string;
  /** Sanitized HTML. */
  html: string;
  phases: PhaseView[];
};

/** What visitors see — also the admin's Preview mode. */
export function ClientDiscoveryView({
  name,
  html,
  phases,
}: ClientDiscoveryViewProps) {
  return (
    <article className="mt-3">
      <h1 className="font-heading text-3xl font-semibold tracking-tight text-balance text-foreground sm:text-4xl">
        {name}
      </h1>
      {html ? (
        <div
          className="rich-text mt-6 text-muted-foreground sm:text-[1.05rem]"
          dangerouslySetInnerHTML={{ __html: html }}
        />
      ) : null}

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

          <Accordion
            type="multiple"
            defaultValue={[phases[0].id]}
            className="grid gap-3"
          >
            {phases.map((phase) => (
              <AccordionItem
                key={phase.id}
                value={phase.id}
                className="overflow-hidden rounded-xl border border-border/80 bg-card/80 last:border-b dark:border-white/[0.08] dark:bg-[#1a1a1a]"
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
                    <p className="text-muted-foreground italic">
                      No details yet.
                    </p>
                  )}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </section>
      ) : null}
    </article>
  );
}

export function PhaseNumber({ value }: { value: number }) {
  return (
    <span
      aria-hidden
      className="flex h-8 min-w-8 shrink-0 items-center justify-center rounded-full bg-[#4FA8C0]/15 px-2 text-xs font-semibold text-[#2f7d92] tabular-nums dark:bg-[#4FA8C0]/20 dark:text-[#84c6d8]"
    >
      {String(value).padStart(2, "0")}
    </span>
  );
}
