"use client";

import { useState, type ReactNode } from "react";

import { InspirationsBrowser } from "@/components/marketing/inspirations-browser";
import { DUMMY_INSPIRATIONS } from "@/constants/dummy-inspirations";
import { cn } from "@/lib/utils";

type ShowcaseSection = {
  id: string;
  title: string;
  description: string;
  body: () => ReactNode;
};

/** Section demos (admin portal → Sections); numbering follows array order. */
const SECTIONS: ShowcaseSection[] = [
  {
    id: "inspirations-browser",
    title: "Inspirations browser",
    description:
      "Link list and live first-screen preview, same body as the Inspirations page.",
    body: () => <InspirationsBrowser items={DUMMY_INSPIRATIONS} />,
  },
];

const sectionNumber = (index: number) => String(index + 1).padStart(2, "0");

export function SectionsExplorer() {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const selected = SECTIONS[selectedIndex];

  if (!selected) {
    return (
      <p className="text-sm text-muted-foreground">
        No sections registered yet.
      </p>
    );
  }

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
          {SECTIONS.map((section, index) => {
            const active = index === selectedIndex;
            return (
              <button
                key={section.id}
                type="button"
                onClick={() => setSelectedIndex(index)}
                aria-current={active ? "true" : undefined}
                title={section.title}
                className={cn(
                  "flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-lg border font-mono text-sm font-semibold transition-colors md:w-full md:min-w-0",
                  active
                    ? "border-primary/40 bg-accent text-accent-foreground"
                    : "border-transparent bg-muted/70 text-muted-foreground hover:bg-muted hover:text-foreground",
                )}
              >
                {sectionNumber(index)}
              </button>
            );
          })}
        </nav>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col gap-3">
        <header className="max-w-2xl space-y-1">
          <p className="text-xs font-medium tracking-[0.16em] text-muted-foreground uppercase">
            Section {sectionNumber(selectedIndex)}
          </p>
          <h2 className="font-heading text-xl font-semibold tracking-tight text-balance sm:text-2xl">
            {selected.title}
          </h2>
          <p className="text-sm text-muted-foreground text-pretty">
            {selected.description}
          </p>
        </header>

        {/* Content-sized stage, capped at the viewport height. */}
        <div className="w-full max-h-[100vh] overflow-auto rounded-xl border border-border bg-card p-3 sm:p-4">
          {selected.body()}
        </div>
      </div>
    </div>
  );
}
