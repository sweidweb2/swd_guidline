"use client";

import { useEffect, useRef, useState } from "react";
import { ExternalLinkIcon, EyeOffIcon, Loader2Icon } from "lucide-react";

import { InspirationsEmpty } from "@/components/marketing/inspirations-empty";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { hostLabel } from "@/lib/url";
import { cn } from "@/lib/utils";
import type { Inspiration } from "@/types/inspiration";

/** First-screen desktop snapshot — scaled into the frame, not interactive. */
const DESKTOP_WIDTH = 1440;
const DESKTOP_HEIGHT = 900;
const PREVIEW_TIMEOUT_MS = 8_000;

type PreviewStatus = "loading" | "ready" | "unavailable";

type InspirationsBrowserProps = {
  items: Inspiration[];
  className?: string;
};

function useScaledDesktopPreview() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const update = () => {
      const { width, height } = el.getBoundingClientRect();
      if (width <= 0) return;
      // Fit the desktop snapshot into the pane (width + height when known).
      const next =
        height > 0
          ? Math.min(width / DESKTOP_WIDTH, height / DESKTOP_HEIGHT)
          : width / DESKTOP_WIDTH;
      setScale(next);
    };

    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return { containerRef, scale };
}

function PreviewFallback({ title, url }: { title: string; url: string }) {
  return (
    <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-4 bg-muted px-6 text-center">
      <div className="flex size-11 items-center justify-center rounded-full border border-border bg-background text-muted-foreground">
        <EyeOffIcon className="size-5" aria-hidden />
      </div>
      <div className="max-w-sm space-y-1.5">
        <p className="font-heading text-sm font-semibold text-foreground">
          Preview unavailable
        </p>
        <p className="text-sm text-muted-foreground text-pretty">
          {title} blocks embedding in other sites. Open it to see the full
          design.
        </p>
      </div>
      <Button size="sm" className="min-h-11 sm:min-h-8" asChild>
        <a href={url} target="_blank" rel="noopener noreferrer">
          Visit website
          <ExternalLinkIcon className="size-3.5" />
        </a>
      </Button>
    </div>
  );
}

function PreviewLoading() {
  return (
    <div className="absolute inset-0 z-20 flex flex-col gap-4 bg-muted p-6 sm:p-8">
      <div className="flex items-center gap-3">
        <Skeleton className="h-8 w-24" />
        <Skeleton className="h-8 flex-1" />
      </div>
      <Skeleton className="h-10 w-2/3 max-w-md" />
      <Skeleton className="h-4 w-full max-w-lg" />
      <Skeleton className="h-4 w-4/5 max-w-md" />
      <div className="mt-auto flex items-center justify-center gap-2 text-muted-foreground">
        <Loader2Icon className="size-4 animate-spin" aria-hidden />
        <span className="text-sm">Loading preview…</span>
      </div>
    </div>
  );
}

/** Height-capped site list + live first-screen preview, for section galleries. */
export function InspirationsBrowser({
  items,
  className,
}: InspirationsBrowserProps) {
  const [selectedId, setSelectedId] = useState(items[0]?.id ?? "");
  const [status, setStatus] = useState<PreviewStatus>(() =>
    items[0]?.embeds === false ? "unavailable" : "loading",
  );
  const { containerRef, scale } = useScaledDesktopPreview();

  const selected =
    items.find((item) => item.id === selectedId) ?? items[0] ?? null;
  const canEmbed = selected?.embeds !== false;
  const previewStatus =
    selected && selected.embeds === false ? "unavailable" : status;

  useEffect(() => {
    if (!selected || selected.embeds === false) return;

    const timeout = window.setTimeout(() => {
      setStatus((current) => (current === "ready" ? current : "unavailable"));
    }, PREVIEW_TIMEOUT_MS);

    return () => window.clearTimeout(timeout);
  }, [selected]);

  if (!selected) {
    return <InspirationsEmpty className={className} />;
  }

  return (
    <div
      className={cn(
        "flex min-h-0 w-full flex-col gap-4 lg:grid lg:grid-cols-[minmax(0,14rem)_minmax(0,1fr)] lg:gap-6 xl:grid-cols-[minmax(0,16rem)_minmax(0,1fr)]",
        className,
      )}
    >
      <aside className="min-w-0">
        <p className="mb-2 text-xs font-medium tracking-wide text-muted-foreground uppercase sm:mb-3">
          Sites
        </p>
        <ul className="flex gap-2 overflow-x-auto pb-1 lg:flex-col lg:gap-1 lg:overflow-visible lg:pb-0">
          {items.map((item) => {
            const active = item.id === selected.id;
            return (
              <li key={item.id} className="shrink-0 lg:shrink">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedId(item.id);
                    setStatus(
                      item.embeds === false ? "unavailable" : "loading",
                    );
                  }}
                  className={cn(
                    "flex min-h-10 w-full min-w-[10rem] flex-col items-start gap-0.5 rounded-lg border px-3 py-2 text-left transition-colors lg:min-w-0",
                    active
                      ? "border-primary/40 bg-accent text-accent-foreground"
                      : "border-transparent bg-muted/70 text-foreground hover:bg-muted",
                  )}
                >
                  <span className="w-full truncate text-sm font-medium">
                    {item.title}
                  </span>
                  <span className="w-full truncate text-xs text-muted-foreground">
                    {item.category} · {hostLabel(item.url)}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </aside>

      <section className="flex min-w-0 flex-col gap-2 sm:gap-3">
        <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between sm:gap-4">
          <div className="min-w-0">
            <h2 className="font-heading truncate text-base font-semibold tracking-tight sm:text-lg">
              {selected.title}
            </h2>
          </div>
          <Button
            variant="outline"
            size="sm"
            className="min-h-11 w-full shrink-0 sm:min-h-8 sm:w-auto"
            asChild
          >
            <a href={selected.url} target="_blank" rel="noopener noreferrer">
              Visit website
              <ExternalLinkIcon className="size-3.5" />
            </a>
          </Button>
        </div>

        <div className="flex flex-col overflow-hidden rounded-xl border border-border bg-card shadow-sm">
          <div className="flex shrink-0 items-center gap-3 border-b border-border bg-muted/80 px-3 py-2">
            <div className="flex shrink-0 items-center gap-1.5" aria-hidden>
              <span className="size-2.5 rounded-full bg-destructive/70" />
              <span className="size-2.5 rounded-full bg-amber-500/70" />
              <span className="size-2.5 rounded-full bg-emerald-500/70" />
            </div>
            <div className="flex min-w-0 flex-1 items-center gap-2 rounded-md border border-border bg-background px-3 py-1.5">
              <span className="truncate font-mono text-xs text-muted-foreground">
                {selected.url}
              </span>
              {previewStatus === "loading" ? (
                <Loader2Icon
                  className="ml-auto size-3.5 shrink-0 animate-spin text-primary"
                  aria-label="Loading preview"
                />
              ) : null}
            </div>
          </div>

          <div
            ref={containerRef}
            className="relative aspect-[1440/900] max-h-[min(22rem,55vh)] w-full overflow-hidden bg-muted"
          >
            {previewStatus === "loading" ? <PreviewLoading /> : null}
            {previewStatus === "unavailable" ? (
              <PreviewFallback title={selected.title} url={selected.url} />
            ) : null}

            {canEmbed && previewStatus !== "unavailable" ? (
              <>
                <div
                  aria-hidden
                  className="pointer-events-none absolute top-0 left-1/2 origin-top overflow-hidden"
                  style={{
                    width: DESKTOP_WIDTH,
                    height: DESKTOP_HEIGHT,
                    transform: `translateX(-50%) scale(${scale})`,
                    opacity: previewStatus === "ready" ? 1 : 0,
                  }}
                >
                  <iframe
                    key={selected.id}
                    title={`Design preview of ${selected.title}`}
                    src={selected.url}
                    tabIndex={-1}
                    loading="lazy"
                    className="size-full border-0 bg-background"
                    sandbox="allow-scripts allow-same-origin"
                    referrerPolicy="no-referrer"
                    onLoad={() => setStatus("ready")}
                    onError={() => setStatus("unavailable")}
                  />
                </div>
                {previewStatus === "ready" ? (
                  <a
                    href={selected.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="absolute inset-0 z-10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
                    aria-label={`Visit ${selected.title}`}
                  />
                ) : null}
              </>
            ) : null}
          </div>
        </div>
      </section>
    </div>
  );
}
