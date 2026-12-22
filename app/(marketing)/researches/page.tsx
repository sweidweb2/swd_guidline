import { LockIcon } from "lucide-react";

import { ModeSwitch } from "@/components/content/mode-switch";
import { ResearchesWorkspace } from "@/components/researches/researches-workspace";
import { publicPath } from "@/constants/routes";
import { getSessionUserId } from "@/data/auth";
import { getResearches } from "@/data/researches";
import { buildMarketingMetadata } from "@/lib/seo/marketing-metadata";

export const metadata = {
  ...buildMarketingMetadata({
    path: publicPath("researches"),
    title: "Researches",
    description:
      "Your research notes: formatted text, highlights and markdown.",
  }),
  // Private page: never indexed.
  robots: { index: false, follow: false },
};

function ResearchesHeading({ count }: { count?: number }) {
  return (
    <header className="mb-6">
      <h1 className="font-heading text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
        Researches
      </h1>
      <p className="mt-2 text-sm text-muted-foreground sm:text-base">
        {count === undefined
          ? "Your research notes, searchable to the last word."
          : `${count} ${count === 1 ? "research" : "researches"} · only visible to you`}
      </p>
    </header>
  );
}

/** Only the signed-in user's own researches, in both Edit and Preview. */
async function SignedIn({ userId }: { userId: string }) {
  const researches = await getResearches(userId);
  return (
    <ModeSwitch
      edit={
        <div className="mt-6">
          <ResearchesHeading count={researches.length} />
          <ResearchesWorkspace researches={researches} editable />
        </div>
      }
      preview={
        <>
          <ResearchesHeading count={researches.length} />
          <ResearchesWorkspace researches={researches} />
        </>
      }
    />
  );
}

export default async function ResearchesPage() {
  // The id from the session claims: the data query doesn't wait on a
  // profile lookup.
  const userId = await getSessionUserId();

  return (
    <main className="mx-auto flex w-full max-w-[1600px] flex-1 flex-col px-4 py-8 sm:px-6 sm:py-10 lg:px-8 lg:py-12">
      {userId ? (
        <SignedIn userId={userId} />
      ) : (
        <>
          <ResearchesHeading />
          <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed px-6 py-16 text-center">
            <LockIcon className="size-8 text-muted-foreground" />
            <p className="font-medium text-foreground">
              Researches are private
            </p>
            <p className="max-w-sm text-sm text-muted-foreground">
              Sign in to read and write your researches.
            </p>
          </div>
        </>
      )}
    </main>
  );
}
