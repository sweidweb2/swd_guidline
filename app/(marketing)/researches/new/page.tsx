import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeftIcon, LockIcon } from "lucide-react";

import { ResearchForm } from "@/components/researches/research-form";
import { RESEARCH_LIMITS } from "@/constants/researches";
import { publicPath } from "@/constants/routes";
import { getSessionUserId } from "@/data/auth";
import { getResearchCategories } from "@/data/researches";

export const metadata: Metadata = {
  title: "New research",
  robots: { index: false, follow: false },
};

/** Full-page form for a new research (signed-in users only). */
export default async function NewResearchPage() {
  // Only the categories and the count: no bodies, no signed covers.
  const userId = await getSessionUserId();
  const user = userId ? await getResearchCategories(userId) : null;
  const full = (user?.count ?? 0) >= RESEARCH_LIMITS.maxResearches;

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col px-4 py-8 sm:px-6 sm:py-10">
      <Link
        href={publicPath("researches")}
        className="inline-flex w-fit items-center gap-1.5 rounded-sm text-sm text-muted-foreground hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
      >
        <ArrowLeftIcon className="size-4" />
        All researches
      </Link>
      <h1 className="mt-4 mb-6 text-sm font-semibold tracking-[0.14em] text-[color:var(--link)] uppercase">
        New research
      </h1>

      {!user || full ? (
        <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed px-6 py-16 text-center">
          <LockIcon className="size-8 text-muted-foreground" />
          <p className="font-medium text-foreground">
            {user
              ? `You have ${RESEARCH_LIMITS.maxResearches} researches, the most allowed`
              : "Sign in to write researches"}
          </p>
        </div>
      ) : (
        <ResearchForm categories={user.categories} />
      )}
    </main>
  );
}
