import Link from "next/link";
import { ArrowUpRightIcon, FileTextIcon } from "lucide-react";

import { cvPath } from "@/constants/routes";
import type { CvSummary } from "@/types/cv";

const updatedFormat = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
});

/** CV card linking to its details page. */
export function CvCard({ cv }: { cv: CvSummary }) {
  return (
    <Link
      href={cvPath(cv.id)}
      className="group flex h-full min-h-60 w-full flex-col rounded-xl border border-border/80 bg-card/80 p-5 transition-[transform,box-shadow,border-color] duration-300 ease-out hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-[0_16px_32px_-20px_rgba(18,18,18,0.3)] focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none dark:border-white/[0.08] dark:bg-[#1a1a1a]"
    >
      <div className="flex items-start justify-between gap-3">
        <span className="inline-flex size-11 items-center justify-center rounded-lg bg-primary/15 text-foreground">
          <FileTextIcon className="size-5" />
        </span>
        <ArrowUpRightIcon className="size-4 text-muted-foreground transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-foreground" />
      </div>
      <h2 className="mt-5 line-clamp-2 font-heading text-lg leading-snug font-semibold text-foreground">
        {cv.name}
      </h2>
      {cv.jobTitle ? (
        <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">
          {cv.jobTitle}
        </p>
      ) : null}
      <p className="mt-auto flex flex-wrap gap-x-3 gap-y-1 pt-6 text-xs text-muted-foreground">
        <span>
          {cv.sectionCount} {cv.sectionCount === 1 ? "section" : "sections"}
        </span>
        <span aria-hidden>·</span>
        <span>Updated {updatedFormat.format(new Date(cv.updatedAt))}</span>
      </p>
    </Link>
  );
}
