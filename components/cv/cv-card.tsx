import Link from "next/link";
import { ArrowUpRightIcon } from "lucide-react";

import { CvEmptyIllustration } from "@/components/cv/cv-empty-illustration";
import { CvMiniPreview } from "@/components/cv/cv-mini-preview";
import { cvPath } from "@/constants/routes";
import type { CvSummary } from "@/types/cv";

const updatedFormat = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
});

/** CV card: a preview of the CV (or a placeholder) and its details. */
export function CvCard({ cv }: { cv: CvSummary }) {
  const empty = cv.sectionCount === 0;
  return (
    <Link
      href={cvPath(cv.id)}
      className="group flex h-full w-full flex-col overflow-hidden rounded-xl border border-border/80 bg-card/80 p-2.5 pb-4 transition-[transform,box-shadow,border-color] duration-300 ease-out hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-[0_16px_32px_-20px_rgba(18,18,18,0.3)] focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none dark:border-white/[0.08] dark:bg-[#1a1a1a]"
    >
      <div className="relative aspect-[16/11] overflow-hidden rounded-lg">
        {empty ? <CvEmptyIllustration /> : <CvMiniPreview cv={cv.preview} />}
        {empty ? (
          <span className="absolute top-2 left-2 rounded-md bg-background/90 px-2 py-1 text-[0.7rem] font-medium text-muted-foreground shadow-sm backdrop-blur">
            No sections yet
          </span>
        ) : null}
      </div>
      <div className="flex flex-1 flex-col px-2.5 pt-4">
        <div className="flex items-start justify-between gap-3">
          <h2 className="line-clamp-2 font-heading text-lg leading-snug font-semibold text-foreground">
            {cv.name}
          </h2>
          <ArrowUpRightIcon className="mt-1 size-4 shrink-0 text-muted-foreground transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-foreground" />
        </div>
        {cv.jobTitle ? (
          <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">
            {cv.jobTitle}
          </p>
        ) : null}
        <p className="mt-auto flex flex-wrap gap-x-3 gap-y-1 pt-4 text-xs text-muted-foreground">
          <span>
            {cv.sectionCount} {cv.sectionCount === 1 ? "section" : "sections"}
          </span>
          <span aria-hidden>·</span>
          <span>Updated {updatedFormat.format(new Date(cv.updatedAt))}</span>
        </p>
      </div>
    </Link>
  );
}
