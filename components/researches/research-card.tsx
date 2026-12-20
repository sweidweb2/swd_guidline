import type { ReactNode } from "react";
import Link from "next/link";

import { Highlighted } from "@/components/researches/highlighted";
import { ResearchCover } from "@/components/researches/research-cover";
import { researchPath } from "@/constants/routes";
import { cn } from "@/lib/utils";
import type { ResearchSummary } from "@/types/research";

const updatedFormat = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
});

/**
 * Research card: cover, category, title, a few lines of the text and the
 * star. Long titles and text end with an ellipsis; the whole card opens the
 * details page.
 */
export function ResearchCard({
  research,
  query = "",
  star,
  actions,
}: {
  research: ResearchSummary;
  /** Highlights matches in the title / category while filtering. */
  query?: string;
  star?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <article className="group relative flex h-full w-full min-w-0 flex-col overflow-hidden rounded-xl border border-border bg-card p-2.5 pb-4 transition-[transform,border-color] duration-300 ease-out hover:-translate-y-0.5 hover:border-foreground/20">
      {research.imageUrl ? (
        <>
          <ResearchCover
            url={research.imageUrl}
            category={research.category}
            className="aspect-[16/10] rounded-lg"
            imgClassName="transition-transform duration-500 ease-out group-hover:scale-[1.03]"
          />
          {star ? (
            <div className="absolute top-4.5 left-4.5 z-10">{star}</div>
          ) : null}
          {actions ? (
            <div className="absolute top-4.5 right-4.5 z-10">{actions}</div>
          ) : null}
        </>
      ) : star || actions ? (
        // No cover: no empty image space; the buttons sit in a top row.
        <div className="relative z-10 flex items-center justify-between gap-2 px-1 pt-1">
          <div>{star}</div>
          <div>{actions}</div>
        </div>
      ) : null}
      <div
        className={cn(
          "flex min-w-0 flex-1 flex-col px-2.5",
          research.imageUrl ? "pt-4" : "pt-2",
        )}
      >
        <p className="truncate text-xs font-semibold tracking-[0.12em] text-[color:var(--link)] uppercase">
          <Highlighted text={research.category} query={query} />
        </p>
        <h2
          dir={research.isLtr ? "ltr" : "rtl"}
          className="mt-1.5 line-clamp-2 font-heading text-lg leading-snug font-semibold break-words text-foreground"
        >
          {/* Stretched link: the whole card opens the details page. */}
          <Link
            href={researchPath(research.id)}
            className="rounded-sm after:absolute after:inset-0 after:rounded-xl focus-visible:outline-none focus-visible:after:ring-3 focus-visible:after:ring-ring/50"
          >
            <Highlighted text={research.title} query={query} />
          </Link>
        </h2>
        {research.excerpt ? (
          <p
            dir={research.isLtr ? "ltr" : "rtl"}
            className="mt-2 line-clamp-3 text-sm leading-relaxed break-words text-muted-foreground"
          >
            {research.excerpt}
          </p>
        ) : null}
        <p className="mt-auto pt-3 text-xs text-muted-foreground tabular-nums">
          Updated {updatedFormat.format(new Date(research.updatedAt))}
        </p>
      </div>
    </article>
  );
}
