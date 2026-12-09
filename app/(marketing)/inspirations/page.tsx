import { AdminOnly } from "@/components/marketing/admin-only";
import { CreateInspirationDialog } from "@/components/marketing/create-inspiration-dialog";
import { InspirationsGrid } from "@/components/marketing/inspirations-grid";
import { getInspirationCategories, getInspirations } from "@/data/inspirations";
import { buildMarketingMetadata } from "@/lib/seo/marketing-metadata";

export const metadata = buildMarketingMetadata({
  path: "/inspirations",
  title: "Inspirations",
  description:
    "Browse design and product sites as cards. Filter by category and open any site.",
});

// Static (ISR): rebuilt when createInspiration calls updateTag(INSPIRATIONS_TAG).
// Hourly revalidation is only a safety net (e.g. rows edited in Studio).
export const revalidate = 3600;

export default async function InspirationsPage() {
  const items = await getInspirations();
  const categories = getInspirationCategories(items);

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-4 py-8 sm:px-6 sm:py-10 lg:py-12">
      <h1 className="sr-only">Inspirations</h1>

      <InspirationsGrid
        items={items}
        categories={categories}
        actions={
          // Portal accounts are invite-only, so signed-in users are admins.
          <AdminOnly>
            <CreateInspirationDialog categories={categories} />
          </AdminOnly>
        }
      />
    </main>
  );
}
