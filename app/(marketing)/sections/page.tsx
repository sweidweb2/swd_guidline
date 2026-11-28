import { SectionsExplorer } from "@/components/marketing/sections-explorer";
import { buildMarketingMetadata } from "@/lib/seo/marketing-metadata";

export const metadata = buildMarketingMetadata({
  path: "/sections",
  title: "Sections",
  description:
    "A library of well-designed UI sections. Pick a number in the sidebar to load that section body.",
});

export default function SectionsPage() {
  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-4 py-8 sm:px-6 sm:py-10 lg:py-12">
      <header className="mb-6 max-w-2xl space-y-2 sm:mb-8 sm:space-y-3">
        <h1 className="font-heading text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
          Sections
        </h1>
        <p className="text-base text-muted-foreground sm:text-lg">
          Pick a section number. Its body loads on the right, capped at 100vh.
        </p>
      </header>

      <SectionsExplorer />
    </main>
  );
}
