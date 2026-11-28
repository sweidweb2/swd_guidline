import { ExternalLinkIcon } from "lucide-react";

import {
  getInspirationLinkKind,
  INSPIRATION_LINK_KIND_LABELS,
} from "@/lib/inspiration-link-kind";
import { cn } from "@/lib/utils";
import type { Inspiration } from "@/types/inspiration";

type InspirationCardProps = {
  item: Inspiration;
};

function hostLabel(url: string) {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

export function InspirationCard({ item }: InspirationCardProps) {
  const kind = getInspirationLinkKind(item.url);
  const host = hostLabel(item.url);

  return (
    <a
      href={item.url}
      target="_blank"
      rel="noopener noreferrer"
      className={cn(
        "group relative flex h-full min-h-[7.5rem] flex-col gap-3 overflow-hidden rounded-xl border border-border/80 bg-white/90 p-4",
        "shadow-[0_1px_0_rgba(255,255,255,0.7)_inset,0_10px_28px_-18px_rgba(18,18,18,0.16)]",
        "backdrop-blur-sm transition-[transform,box-shadow,border-color] duration-300 ease-out",
        "hover:-translate-y-0.5 hover:border-primary/45",
        "hover:shadow-[0_1px_0_rgba(255,255,255,0.85)_inset,0_18px_36px_-16px_rgba(18,18,18,0.22)]",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
        "dark:border-white/[0.09] dark:bg-brand-dark-raised",
        "dark:shadow-[0_1px_0_rgba(255,255,255,0.05)_inset,0_16px_36px_-20px_rgba(0,0,0,0.8)]",
        "dark:hover:border-primary/40",
      )}
    >
      <span
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-primary/50 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100"
      />

      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 flex-wrap items-center gap-1.5">
          <span className="inline-flex max-w-full truncate rounded-md border border-border bg-muted/60 px-2 py-0.5 text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
            {item.category}
          </span>
          <span className="inline-flex rounded-md bg-primary/15 px-2 py-0.5 text-[11px] font-medium text-foreground dark:text-primary">
            {INSPIRATION_LINK_KIND_LABELS[kind]}
          </span>
        </div>
        <span className="flex size-8 shrink-0 items-center justify-center rounded-full border border-border bg-background text-muted-foreground transition-colors group-hover:border-primary/40 group-hover:bg-primary group-hover:text-primary-foreground">
          <ExternalLinkIcon className="size-3.5" />
        </span>
      </div>

      <div className="mt-auto min-w-0 space-y-1">
        <p className="font-heading truncate text-base font-semibold tracking-tight text-foreground">
          {item.title}
        </p>
        <p className="truncate font-mono text-xs text-muted-foreground">
          {host}
        </p>
      </div>
    </a>
  );
}
