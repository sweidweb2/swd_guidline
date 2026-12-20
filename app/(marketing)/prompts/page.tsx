import { LockIcon } from "lucide-react";

import { ModeSwitch } from "@/components/content/mode-switch";
import { PromptsWorkspace } from "@/components/prompts/prompts-workspace";
import { publicPath } from "@/constants/routes";
import { getSessionUserId } from "@/data/auth";
import { getPromptSummaries } from "@/data/prompts";
import { buildMarketingMetadata } from "@/lib/seo/marketing-metadata";

export const metadata = buildMarketingMetadata({
  path: publicPath("prompts"),
  title: "Prompts",
  description: "Your most used AI prompts, ready to copy.",
});

function PromptsHeading({ count }: { count?: number }) {
  return (
    <header className="mb-6">
      <h1 className="font-heading text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
        Prompts
      </h1>
      <p className="mt-2 text-sm text-muted-foreground sm:text-base">
        {count === undefined
          ? "Your most used prompts, ready to copy."
          : `${count} ${count === 1 ? "prompt" : "prompts"} · only visible to you`}
      </p>
    </header>
  );
}

/** Only the signed-in user's own prompts, in both Edit and Preview. */
async function SignedIn({ userId }: { userId: string }) {
  // Summaries only (plus the first prompt's text); others load when opened.
  const { prompts, firstText } = await getPromptSummaries(userId);
  return (
    <ModeSwitch
      edit={
        <div className="mt-6">
          <PromptsHeading count={prompts.length} />
          <PromptsWorkspace prompts={prompts} firstText={firstText} editable />
        </div>
      }
      preview={
        <>
          <PromptsHeading count={prompts.length} />
          <PromptsWorkspace prompts={prompts} firstText={firstText} />
        </>
      }
    />
  );
}

export default async function PromptsPage() {
  // The id from the session claims: the data query doesn't wait on a
  // profile lookup.
  const userId = await getSessionUserId();

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-4 py-8 sm:px-6 sm:py-10 lg:py-12">
      {userId ? (
        <SignedIn userId={userId} />
      ) : (
        <>
          <PromptsHeading />
          <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed px-6 py-16 text-center">
            <LockIcon className="size-8 text-muted-foreground" />
            <p className="font-medium text-foreground">Prompts are private</p>
            <p className="max-w-sm text-sm text-muted-foreground">
              Sign in to see and copy your saved prompts.
            </p>
          </div>
        </>
      )}
    </main>
  );
}
