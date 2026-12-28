import { ModeSwitch } from "@/components/content/mode-switch";
import { ResourceConceptsBoard } from "@/components/resource-concepts/resource-concepts-board";
import { publicPath } from "@/constants/routes";
import {
  getResourceConceptCategories,
  getResourceConcepts,
} from "@/data/resource-concepts";
import { buildMarketingMetadata } from "@/lib/seo/marketing-metadata";

export const metadata = buildMarketingMetadata({
  path: publicPath("concepts"),
  title: "Concepts",
  description: "Concepts by category, each explained with its resources.",
});

function ConceptsHeading({ count }: { count: number }) {
  return (
    <header className="mb-6">
      <h1 className="font-heading text-3xl font-semibold tracking-tight text-balance text-foreground sm:text-4xl">
        Concepts
      </h1>
      <p className="mt-2 text-sm text-muted-foreground sm:text-base">
        {count > 0
          ? `${count} ${count === 1 ? "concept" : "concepts"} · open one to read it`
          : "Concepts by category, each explained with its resources."}
      </p>
    </header>
  );
}

export default async function ConceptsPage() {
  const concepts = await getResourceConcepts();
  const categories = getResourceConceptCategories(concepts);

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-4 py-8 sm:px-6 sm:py-10 lg:py-12">
      <ModeSwitch
        edit={
          <div className="mt-6">
            <ConceptsHeading count={concepts.length} />
            <ResourceConceptsBoard
              concepts={concepts}
              categories={categories}
              editable
            />
          </div>
        }
        preview={
          <>
            <ConceptsHeading count={concepts.length} />
            <ResourceConceptsBoard
              concepts={concepts}
              categories={categories}
            />
          </>
        }
      />
    </main>
  );
}
