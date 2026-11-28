import { InspirationsBrowser } from "@/components/marketing/inspirations-browser";
import { DUMMY_INSPIRATIONS } from "@/constants/inspirations";
import { buildMarketingMetadata } from "@/lib/seo/marketing-metadata";

export const metadata = buildMarketingMetadata({
  path: "/inspirations",
  title: "Inspirations",
  description:
    "Browse design and product sites in a live preview — click a link to load it on the screen.",
});

export default function InspirationsPage() {
  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-4 py-8 sm:px-6 sm:py-10 lg:py-12">
      <header className="mb-6 max-w-2xl space-y-2 sm:mb-8 sm:space-y-3">
        <h1 className="font-heading text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
          Inspirations
        </h1>
        <p className="text-base text-muted-foreground sm:text-lg">
          Pick a site on the left — the live screen loads a preview on the
          right.
        </p>
      </header>

      <InspirationsBrowser items={DUMMY_INSPIRATIONS} />
    </main>
  );
}
