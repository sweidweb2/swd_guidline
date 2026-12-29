import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeftIcon } from "lucide-react";

import { ModeSwitch } from "@/components/content/mode-switch";
import { MarkdownPreview } from "@/components/prompts/markdown-preview";
import { ResearchCover } from "@/components/researches/research-cover";
import { ResearchDetailActions } from "@/components/researches/research-detail-actions";
import { ResearchDocuments } from "@/components/researches/research-documents";
import { ResearchForm } from "@/components/researches/research-form";
import { publicPath } from "@/constants/routes";
import { getSessionUserId } from "@/data/auth";
import { getResearchDocuments } from "@/data/research-documents";
import { getResearch, getResearchCategories } from "@/data/researches";
import { cn } from "@/lib/utils";
import type { Research } from "@/types/research";
import { researchIdSchema } from "@/validations/research";

// Private page: never indexed.
const PRIVATE = { robots: { index: false, follow: false } } as const;

/** Content with the documents at its right (below it on small screens). */
const WITH_SIDEBAR =
  "grid gap-10 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start xl:grid-cols-[minmax(0,1fr)_28rem] 2xl:grid-cols-[minmax(0,1fr)_38rem]";
/** Stays in view while the content scrolls; scrolls itself when taller. */
const SIDEBAR =
  "min-w-0 lg:sticky lg:max-h-[calc(100dvh-9rem)] lg:overflow-y-auto";

const dateFormat = new Intl.DateTimeFormat("en-US", {
  month: "long",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
});

async function loadResearch(researchId: string) {
  // Malformed ids are a 404, not a database error.
  if (!researchIdSchema.safeParse(researchId).success) return null;
  // Signed out → nothing to show. Otherwise only the user's own research.
  // The id comes from the session claims, so no profile lookup comes first.
  const userId = await getSessionUserId();
  if (!userId) return null;
  const research = await getResearch(researchId, userId);
  return research ? { research, userId } : null;
}

export async function generateMetadata(
  props: PageProps<"/researches/[researchId]">,
): Promise<Metadata> {
  const { researchId } = await props.params;
  const found = await loadResearch(researchId);
  return {
    ...PRIVATE,
    title: found ? `${found.research.title} — Research` : "Research not found",
  };
}

function ResearchArticle({
  research,
  actions,
}: {
  research: Research;
  actions: React.ReactNode;
}) {
  const edited = research.updatedAt !== research.createdAt;
  // English reads left to right, Arabic right to left.
  const dir = research.isLtr ? "ltr" : "rtl";
  const lang = research.isLtr ? undefined : "ar";
  return (
    <article className="w-full min-w-0">
      <Link
        href={publicPath("researches")}
        className="inline-flex items-center gap-1.5 rounded-sm text-sm text-muted-foreground hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
      >
        <ArrowLeftIcon className="size-4" />
        All researches
      </Link>

      <header className="mt-5">
        <p className="text-xs font-semibold tracking-[0.14em] text-[color:var(--link)] uppercase">
          {research.category}
        </p>
        <div className="mt-2 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          {/* flex-1 so an Arabic (RTL) title starts at the right edge. */}
          <h1
            dir={dir}
            lang={lang}
            className="min-w-0 flex-1 text-start font-heading text-3xl leading-tight font-semibold tracking-tight [overflow-wrap:anywhere] text-foreground sm:text-4xl"
          >
            {research.title}
          </h1>
          <div className="shrink-0">{actions}</div>
        </div>
        <p className="mt-3 text-sm text-muted-foreground">
          {research.speaker ? (
            <>
              <span className="text-foreground">
                By{" "}
                <bdi dir={dir} lang={lang} className="font-medium">
                  {research.speaker}
                </bdi>
              </span>
              <span aria-hidden> · </span>
            </>
          ) : null}
          {edited ? "Updated" : "Created"}{" "}
          {dateFormat.format(
            new Date(edited ? research.updatedAt : research.createdAt),
          )}
        </p>
      </header>

      {research.imageUrl ? (
        // The cover sits at the side the text starts from.
        <div dir={dir}>
          <ResearchCover
            url={research.imageUrl}
            category={research.category}
            className="mt-6 aspect-[16/9] w-full max-w-4xl rounded-xl border"
          />
        </div>
      ) : null}

      {research.body ? (
        <div
          dir={dir}
          lang={lang}
          className="rich-text mt-8 text-foreground"
          // Sanitized in getResearch() with sanitizeRichText().
          dangerouslySetInnerHTML={{ __html: research.body }}
        />
      ) : null}

      {research.markdown ? (
        <section
          aria-label="Markdown"
          dir={dir}
          lang={lang}
          className={research.body ? "mt-10 border-t pt-8" : "mt-8"}
        >
          <MarkdownPreview source={research.markdown} />
        </section>
      ) : null}

      {research.references ? (
        <section
          aria-labelledby="research-references"
          dir={dir}
          lang={lang}
          className="mt-10 border-t pt-6"
        >
          <h2
            id="research-references"
            className="font-heading text-lg font-semibold tracking-tight text-foreground"
          >
            {research.isLtr ? "References" : "المراجع"}
          </h2>
          <div
            className="rich-text mt-3 text-sm text-foreground"
            // Sanitized in getResearch() with sanitizeRichText().
            dangerouslySetInnerHTML={{ __html: research.references }}
          />
        </section>
      ) : null}
    </article>
  );
}

export default async function ResearchPage(
  props: PageProps<"/researches/[researchId]">,
) {
  const { researchId } = await props.params;
  // The form's category suggestions and the documents load alongside the research (only the
  // category column; a signed-out visitor gets a 404 either way).
  const userId = await getSessionUserId();
  const validId = researchIdSchema.safeParse(researchId).success;
  const [found, suggestions, documents] = await Promise.all([
    loadResearch(researchId),
    userId ? getResearchCategories(userId) : null,
    userId && validId ? getResearchDocuments(researchId, userId) : [],
  ]);
  if (!found || !suggestions) notFound();
  const { research } = found;
  const { categories } = suggestions;

  return (
    <main className="flex w-full flex-1 flex-col px-4 py-8 sm:px-6 sm:py-10 lg:py-12">
      <ModeSwitch
        edit={
          // Edit mode: the research is shown in its inputs, edited in place.
          <div className="mt-6 w-full">
            <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
              <Link
                href={publicPath("researches")}
                className="inline-flex items-center gap-1.5 rounded-sm text-sm text-muted-foreground hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
              >
                <ArrowLeftIcon className="size-4" />
                All researches
              </Link>
              <ResearchDetailActions research={research} editable />
            </div>
            <div className={WITH_SIDEBAR}>
              {/* Remounts with the saved values after each save. */}
              <ResearchForm
                key={research.updatedAt}
                research={research}
                categories={categories}
              />
              {/* Documents save on their own, apart from the form. */}
              <aside className={cn(SIDEBAR, "lg:top-32")}>
                <ResearchDocuments
                  researchId={research.id}
                  documents={documents}
                  editable
                />
              </aside>
            </div>
          </div>
        }
        preview={
          <div className={documents.length > 0 ? WITH_SIDEBAR : undefined}>
            <ResearchArticle
              research={research}
              actions={
                <ResearchDetailActions research={research} editable={false} />
              }
            />
            {documents.length > 0 ? (
              <aside className={cn(SIDEBAR, "lg:top-20")}>
                <ResearchDocuments
                  researchId={research.id}
                  documents={documents}
                />
              </aside>
            ) : null}
          </div>
        }
      />
    </main>
  );
}
