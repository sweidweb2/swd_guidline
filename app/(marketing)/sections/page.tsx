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
      <h1 className="sr-only">Sections</h1>
      <SectionsExplorer />
    </main>
  );
}
