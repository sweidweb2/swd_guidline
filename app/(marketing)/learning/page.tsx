import { ModeSwitch } from "@/components/content/mode-switch";
import { ConceptsBoard } from "@/components/learning/concepts-board";
import { publicPath } from "@/constants/routes";
import { getConceptSummaries } from "@/data/concepts";
import { buildMarketingMetadata } from "@/lib/seo/marketing-metadata";

export const metadata = buildMarketingMetadata({
  path: publicPath("learning"),
  title: "Learning",
  description: "Concepts to learn, each with its resources.",
});

function LearningHeading({ count }: { count: number }) {
  return (
    <header className="mb-6">
      <h1 className="font-heading text-3xl font-semibold tracking-tight text-balance text-foreground sm:text-4xl">
        Learning
      </h1>
      <p className="mt-2 text-sm text-muted-foreground sm:text-base">
        {count > 0
          ? `${count} ${count === 1 ? "concept" : "concepts"} · open one to see its resources`
          : "Concepts to learn, each with its resources."}
      </p>
    </header>
  );
}

export default async function LearningPage() {
  // Names and order only; a concept's resources load when it's opened.
  const concepts = await getConceptSummaries();

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-4 py-8 sm:px-6 sm:py-10 lg:py-12">
      <ModeSwitch
        edit={
          <div className="mt-6">
            <LearningHeading count={concepts.length} />
            <ConceptsBoard concepts={concepts} editable />
          </div>
        }
        preview={
          <>
            <LearningHeading count={concepts.length} />
            <ConceptsBoard concepts={concepts} />
          </>
        }
      />
    </main>
  );
}
