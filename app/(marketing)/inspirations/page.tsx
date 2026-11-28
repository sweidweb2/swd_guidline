import { CreateInspirationDialog } from "@/components/marketing/create-inspiration-dialog";
import { InspirationsGrid } from "@/components/marketing/inspirations-grid";
import { getAuthUser } from "@/data/auth";
import { getInspirationCategories, getInspirations } from "@/data/inspirations";
import { buildMarketingMetadata } from "@/lib/seo/marketing-metadata";

export const metadata = buildMarketingMetadata({
  path: "/inspirations",
  title: "Inspirations",
  description:
    "Browse design and product sites as cards. Filter by category and open any site.",
});

export default async function InspirationsPage() {
  const [user, items, categories] = await Promise.all([
    getAuthUser(),
    getInspirations(),
    getInspirationCategories(),
  ]);

  // Portal accounts are invite-only — treat signed-in users as admins.
  const isAdmin = Boolean(user);

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-4 py-8 sm:px-6 sm:py-10 lg:py-12">
      <h1 className="sr-only">Inspirations</h1>

      <InspirationsGrid
        items={items}
        categories={categories}
        actions={
          isAdmin ? <CreateInspirationDialog categories={categories} /> : null
        }
      />
    </main>
  );
}
