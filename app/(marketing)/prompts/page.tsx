import { LockIcon } from "lucide-react";

import { ModeSwitch } from "@/components/content/mode-switch";
import { PromptsWorkspace } from "@/components/prompts/prompts-workspace";
import { publicPath } from "@/constants/routes";
import { getCurrentPortalUser } from "@/data/auth";
import { getPrompts } from "@/data/prompts";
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
  const prompts = await getPrompts(userId);
  return (
    <ModeSwitch
      edit={
        <div className="mt-6">
          <PromptsHeading count={prompts.length} />
          <PromptsWorkspace prompts={prompts} editable />
        </div>
      }
      preview={
        <>
          <PromptsHeading count={prompts.length} />
          <PromptsWorkspace prompts={prompts} />
        </>
      }
    />
  );
}

export default async function PromptsPage() {
  const user = await getCurrentPortalUser();

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-4 py-8 sm:px-6 sm:py-10 lg:py-12">
      {user ? (
        <SignedIn userId={user.id} />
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
