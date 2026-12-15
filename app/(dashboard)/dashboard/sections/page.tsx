import type { Metadata } from "next";

import { SectionsExplorer } from "@/components/marketing/sections-explorer";

// Admin-only for now (moved from the public /sections page).
export const metadata: Metadata = { title: "Sections" };

export default function SectionsPage() {
  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="font-heading text-2xl font-semibold tracking-tight text-foreground">
          Sections
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          A library of UI sections. Pick a number to load that section body.
        </p>
      </div>
      <SectionsExplorer />
    </div>
  );
}
