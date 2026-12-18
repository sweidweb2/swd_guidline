"use client";

import { lazy, Suspense } from "react";

import { cn } from "@/lib/utils";

// react-markdown + remark-gfm load only when a preview is actually shown.
const MarkdownPreview = lazy(() =>
  import("@/components/prompts/markdown-preview").then((m) => ({
    default: m.MarkdownPreview,
  })),
);

/** Starts the markdown renderer download early, e.g. on hover of a tab. */
export function preloadMarkdownPreview() {
  void import("@/components/prompts/markdown-preview");
}

/** `MarkdownPreview` for Client Components, loaded on first render. */
export function LazyMarkdownPreview({
  source,
  className,
}: {
  source: string;
  className?: string;
}) {
  return (
    <Suspense
      fallback={
        <div
          aria-busy="true"
          className={cn(
            "markdown animate-pulse text-muted-foreground",
            className,
          )}
        >
          <span className="sr-only">Loading preview…</span>
        </div>
      }
    >
      <MarkdownPreview source={source} className={className} />
    </Suspense>
  );
}
