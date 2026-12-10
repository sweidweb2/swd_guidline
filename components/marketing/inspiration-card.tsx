import { ExternalLinkIcon, StarIcon } from "lucide-react";

import {
  getInspirationLinkKind,
  INSPIRATION_LINK_KIND_LABELS,
} from "@/lib/inspiration-link-kind";
import { hostLabel } from "@/lib/url";
import { cn } from "@/lib/utils";
import type { Inspiration } from "@/types/inspiration";

type InspirationCardProps = {
  item: Inspiration;
  /** Admins get a clickable star; everyone else only sees a starred badge. */
  canStar?: boolean;
  onToggleStar?: (item: Inspiration) => void;
};

const STAR_ON =
  "fill-amber-400 text-amber-400 drop-shadow-[0_0_6px_rgba(251,191,36,0.75)]";

export function InspirationCard({
  item,
  canStar = false,
  onToggleStar,
}: InspirationCardProps) {
  const kind = getInspirationLinkKind(item.url);
  const host = hostLabel(item.url);
  const starred = item.starred === true;
  const showStar = canStar || starred;

  return (
    <div className="group relative h-full transition-transform duration-300 ease-out hover:-translate-y-0.5">
      <InspirationCardLink
        item={item}
        kind={kind}
        host={host}
        reserveStar={showStar}
      />
      {canStar ? (
        <button
          type="button"
          aria-pressed={starred}
          aria-label={
            starred
              ? `Remove ${item.title} from favorites`
              : `Add ${item.title} to favorites`
          }
          title={starred ? "Remove from favorites" : "Add to favorites"}
          onClick={() => onToggleStar?.(item)}
          className={cn(
            "absolute top-4 right-4 z-10 flex size-8 items-center justify-center rounded-full border bg-background transition-[color,border-color,box-shadow,transform] duration-200 active:scale-90",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
            starred
              ? "border-amber-400/60 shadow-[0_0_14px_-2px_rgba(251,191,36,0.55)]"
              : "border-border text-muted-foreground hover:border-amber-400/60 hover:text-amber-500",
          )}
        >
          <StarIcon
            className={cn(
              "size-4 transition-[fill,color,filter] duration-200",
              starred && STAR_ON,
            )}
            aria-hidden
          />
        </button>
      ) : starred ? (
        <span
          role="img"
          aria-label="Favorite"
          className="pointer-events-none absolute top-4 right-4 z-10 flex size-8 items-center justify-center rounded-full border border-amber-400/60 bg-background shadow-[0_0_14px_-2px_rgba(251,191,36,0.55)]"
        >
          <StarIcon className={cn("size-4", STAR_ON)} aria-hidden />
        </span>
      ) : null}
    </div>
  );
}

function InspirationCardLink({
  item,
  kind,
  host,
  reserveStar,
}: {
  item: Inspiration;
  kind: ReturnType<typeof getInspirationLinkKind>;
  host: string;
  /** Leave room in the header for the star sitting over the top-right corner. */
  reserveStar: boolean;
}) {
  return (
    <a
      href={item.url}
      target="_blank"
      rel="noopener noreferrer"
      className={cn(
        "relative flex h-full min-h-[7.5rem] flex-col gap-3 overflow-hidden rounded-xl border border-border/80 bg-white/90 p-4",
        "shadow-[0_1px_0_rgba(255,255,255,0.7)_inset,0_10px_28px_-18px_rgba(18,18,18,0.16)]",
        "transition-[box-shadow,border-color] duration-300 ease-out",
        "group-hover:border-primary/45",
        "group-hover:shadow-[0_1px_0_rgba(255,255,255,0.85)_inset,0_18px_36px_-16px_rgba(18,18,18,0.22)]",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
        "dark:border-white/[0.09] dark:bg-brand-dark-raised",
        "dark:shadow-[0_1px_0_rgba(255,255,255,0.05)_inset,0_16px_36px_-20px_rgba(0,0,0,0.8)]",
        "dark:group-hover:border-primary/40",
      )}
    >
      <span
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-primary/50 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100"
      />

      <div
        className={cn(
          "flex items-start justify-between gap-3",
          reserveStar && "pr-10",
        )}
      >
        <div className="flex min-w-0 flex-wrap items-center gap-1.5">
          <span className="inline-flex max-w-full truncate rounded-md border border-border bg-muted/60 px-2 py-0.5 text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
            {item.category}
          </span>
          <span className="inline-flex rounded-md bg-primary/15 px-2 py-0.5 text-[11px] font-medium text-foreground dark:text-primary">
            {INSPIRATION_LINK_KIND_LABELS[kind]}
          </span>
        </div>
      </div>

      <div className="mt-auto flex items-end justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <p className="font-heading truncate text-base font-semibold tracking-tight text-foreground">
            {item.title}
          </p>
          <p className="truncate font-mono text-xs text-muted-foreground">
            {host}
          </p>
        </div>
        <span className="flex size-8 shrink-0 items-center justify-center rounded-full border border-border bg-background text-muted-foreground transition-colors group-hover:border-primary/40 group-hover:bg-primary group-hover:text-primary-foreground">
          <ExternalLinkIcon className="size-3.5" />
        </span>
      </div>
    </a>
  );
}
