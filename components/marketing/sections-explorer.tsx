"use client";

import { useMemo, useState, type ReactNode } from "react";

import {
  InspirationsBrowserSection,
  PlaceholderFeaturesSection,
  PlaceholderHeroSection,
} from "@/components/marketing/section-bodies";
import { SectionShowcaseFrame } from "@/components/marketing/section-showcase-frame";
import { SHOWCASE_SECTIONS } from "@/constants/showcase-sections";
import { cn } from "@/lib/utils";

const SECTION_BODIES: Record<string, () => ReactNode> = {
  "inspirations-browser": () => <InspirationsBrowserSection />,
  "placeholder-hero": () => <PlaceholderHeroSection />,
  "placeholder-features": () => <PlaceholderFeaturesSection />,
};

export function SectionsExplorer() {
  const [selectedId, setSelectedId] = useState(SHOWCASE_SECTIONS[0]?.id ?? "");

  const selected = useMemo(
    () =>
      SHOWCASE_SECTIONS.find((section) => section.id === selectedId) ??
      SHOWCASE_SECTIONS[0] ??
      null,
    [selectedId],
  );

  if (!selected) {
    return (
      <p className="text-sm text-muted-foreground">
        No sections registered yet.
      </p>
    );
  }

  const Body = SECTION_BODIES[selected.id];

  return (
    <div className="flex flex-1 flex-col gap-4 md:grid md:grid-cols-[4.5rem_minmax(0,1fr)] md:gap-6 lg:grid-cols-[5.5rem_minmax(0,1fr)]">
      <aside className="min-w-0 md:sticky md:top-20 md:self-start">
        <p className="mb-2 text-xs font-medium tracking-wide text-muted-foreground uppercase md:mb-3 md:text-center">
          Sections
        </p>
        <nav
          aria-label="Section numbers"
          className="flex gap-2 overflow-x-auto pb-1 md:flex-col md:items-stretch md:gap-1.5 md:overflow-visible md:pb-0"
        >
          {SHOWCASE_SECTIONS.map((section) => {
            const active = section.id === selected.id;
            const label = String(section.index).padStart(2, "0");
            return (
              <button
                key={section.id}
                type="button"
                onClick={() => setSelectedId(section.id)}
                aria-current={active ? "true" : undefined}
                title={section.title}
                className={cn(
                  "flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-lg border font-mono text-sm font-semibold transition-colors md:w-full md:min-w-0",
                  active
                    ? "border-primary/40 bg-accent text-accent-foreground"
                    : "border-transparent bg-muted/70 text-muted-foreground hover:bg-muted hover:text-foreground",
                )}
              >
                {label}
              </button>
            );
          })}
        </nav>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col gap-3">
        <header className="max-w-2xl space-y-1">
          <p className="text-xs font-medium tracking-[0.16em] text-muted-foreground uppercase">
            Section {String(selected.index).padStart(2, "0")}
          </p>
          <h2 className="font-heading text-xl font-semibold tracking-tight text-balance sm:text-2xl">
            {selected.title}
          </h2>
          <p className="text-sm text-muted-foreground text-pretty">
            {selected.description}
          </p>
        </header>

        <SectionShowcaseFrame>{Body ? Body() : null}</SectionShowcaseFrame>
      </div>
    </div>
  );
}
