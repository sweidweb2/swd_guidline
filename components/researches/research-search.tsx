"use client";

import { useEffect, useId, useRef, useState } from "react";
import { useRouter } from "nextjs-toploader/app";
import { SearchIcon, StarIcon, XIcon } from "lucide-react";

import { Highlighted } from "@/components/researches/highlighted";
import { ResearchCover } from "@/components/researches/research-cover";
import { Spinner } from "@/components/ui/spinner";
import { RESEARCH_SEARCH } from "@/constants/researches";
import { researchPath } from "@/constants/routes";
import { cn } from "@/lib/utils";
import type { ResearchSearchResponse } from "@/types/research";

const DEBOUNCE_MS = 220;

/** The last finished request; anything else is derived from the query. */
type Settled =
  | { query: string; response: ResearchSearchResponse }
  | { query: string; error: true };

type State =
  | { kind: "idle" }
  | { kind: "loading" }
  | { kind: "done"; response: ResearchSearchResponse }
  | { kind: "error" };

/**
 * Search box with a Telegram-style results dropdown: compact rows with a
 * thumbnail, the title and a snippet around the match, hits highlighted.
 * Titles and categories are searched first; when nothing matches there the
 * server searches the full text. Arrow keys move, Enter opens, Esc closes.
 */
export function ResearchSearch({
  value,
  onChange,
  onResults,
}: {
  value: string;
  onChange: (query: string) => void;
  /** The latest server response (or null when cleared), for the grid. */
  onResults?: (response: ResearchSearchResponse | null) => void;
}) {
  const ids = useId();
  const router = useRouter();
  const box = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [settled, setSettled] = useState<Settled | null>(null);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const onResultsRef = useRef(onResults);
  useEffect(() => {
    onResultsRef.current = onResults;
  }, [onResults]);

  const query = value.trim();
  const searchable = query.length >= RESEARCH_SEARCH.minQuery;
  const state: State = !searchable
    ? { kind: "idle" }
    : settled?.query !== query
      ? { kind: "loading" }
      : "error" in settled
        ? { kind: "error" }
        : { kind: "done", response: settled.response };

  // Debounced fetch; a newer query aborts the older request.
  useEffect(() => {
    if (!searchable) return;
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      try {
        const res = await fetch(
          `/api/researches/search?q=${encodeURIComponent(query)}`,
          { signal: controller.signal, cache: "no-store" },
        );
        if (!res.ok) throw new Error(String(res.status));
        const response = (await res.json()) as ResearchSearchResponse;
        setSettled({ query, response });
        setActive(-1);
        onResultsRef.current?.(response);
      } catch (error) {
        if (controller.signal.aborted) return;
        console.error("[researches.search]", error);
        setSettled({ query, error: true });
      }
    }, DEBOUNCE_MS);
    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [query, searchable]);

  // Close when clicking outside.
  useEffect(() => {
    if (!open) return;
    function onPointer(event: PointerEvent) {
      if (!box.current?.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener("pointerdown", onPointer);
    return () => document.removeEventListener("pointerdown", onPointer);
  }, [open]);

  // While a new query loads, keep showing the previous results (dimmed).
  const shownResponse =
    state.kind === "done"
      ? state.response
      : settled && "response" in settled && state.kind === "loading"
        ? settled.response
        : null;
  const results = shownResponse?.results ?? [];
  const showDropdown = open && searchable;
  const listId = `${ids}-results`;
  const optionId = (i: number) => `${ids}-option-${i}`;

  function go(index: number) {
    const hit = results[index];
    if (!hit) return;
    setOpen(false);
    router.push(researchPath(hit.id));
  }

  return (
    <div ref={box} className="relative w-full sm:max-w-md">
      <SearchIcon
        aria-hidden
        className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
      />
      <input
        ref={input}
        type="search"
        role="combobox"
        aria-label="Search researches"
        aria-expanded={showDropdown}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={active >= 0 ? optionId(active) : undefined}
        autoComplete="off"
        spellCheck={false}
        maxLength={RESEARCH_SEARCH.maxQuery}
        placeholder="Search titles, categories and text…"
        value={value}
        onChange={(event) => {
          onChange(event.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onKeyDown={(event) => {
          if (event.key === "Escape") {
            if (showDropdown) {
              event.preventDefault();
              setOpen(false);
            }
          } else if (event.key === "ArrowDown" && results.length > 0) {
            event.preventDefault();
            setOpen(true);
            setActive((i) => (i + 1) % results.length);
          } else if (event.key === "ArrowUp" && results.length > 0) {
            event.preventDefault();
            setActive((i) => (i <= 0 ? results.length - 1 : i - 1));
          } else if (event.key === "Enter") {
            event.preventDefault();
            if (active >= 0) go(active);
            else setOpen(false);
          }
        }}
        className="h-11 w-full rounded-lg border border-input bg-background pr-10 pl-9 text-base shadow-xs transition-[box-shadow,border-color] outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 sm:h-10 sm:text-sm dark:bg-input/30 [&::-webkit-search-cancel-button]:hidden"
      />
      {value ? (
        <button
          type="button"
          aria-label="Clear search"
          onClick={() => {
            onChange("");
            setOpen(false);
            input.current?.focus();
          }}
          className="absolute top-1/2 right-1.5 flex size-8 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
        >
          <XIcon className="size-4" />
        </button>
      ) : null}

      {showDropdown ? (
        <div className="absolute inset-x-0 top-full z-40 mt-2 overflow-hidden rounded-xl border bg-popover text-popover-foreground shadow-lg">
          <div className="flex items-center justify-between gap-3 border-b px-3 py-2 text-xs text-muted-foreground">
            <span className="truncate">
              {state.kind === "done"
                ? state.response.mode === "title"
                  ? "Titles & categories"
                  : "Found in the text"
                : "Searching…"}
            </span>
            {state.kind === "done" ? (
              <span className="shrink-0 tabular-nums">
                {results.length} {results.length === 1 ? "result" : "results"}
              </span>
            ) : state.kind === "loading" ? (
              <Spinner className="size-3.5" />
            ) : null}
          </div>

          {state.kind === "error" ? (
            <p className="px-3 py-6 text-center text-sm text-muted-foreground">
              Search failed. Try again.
            </p>
          ) : state.kind === "done" && results.length === 0 ? (
            <p className="px-3 py-6 text-center text-sm break-words text-muted-foreground">
              No research mentions “{state.response.query}”.
            </p>
          ) : (
            <ul
              id={listId}
              role="listbox"
              aria-label="Search results"
              className={cn(
                "max-h-[min(26rem,60dvh)] overflow-y-auto overscroll-contain py-1",
                state.kind === "loading" && "opacity-60",
              )}
            >
              {results.map((hit, i) => {
                const q = shownResponse?.query ?? query;
                return (
                  <li
                    key={hit.id}
                    id={optionId(i)}
                    role="option"
                    aria-selected={active === i}
                    onPointerMove={() => setActive(i)}
                    onPointerDown={(event) => event.preventDefault()}
                    onClick={() => go(i)}
                    className={cn(
                      "flex cursor-pointer gap-3 px-3 py-2.5",
                      active === i && "bg-muted",
                    )}
                  >
                    <ResearchCover
                      url={hit.imageUrl}
                      category={hit.category}
                      small
                      className="size-11 shrink-0 rounded-full"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex min-w-0 items-center gap-2">
                        <p
                          dir={hit.isLtr ? "ltr" : "rtl"}
                          className="min-w-0 flex-1 truncate text-sm font-semibold text-foreground"
                        >
                          {hit.matchedIn === "title" ? (
                            <Highlighted text={hit.title} query={q} />
                          ) : (
                            hit.title
                          )}
                        </p>
                        {hit.isStarred ? (
                          <StarIcon
                            aria-label="Starred"
                            className="size-3.5 shrink-0 fill-amber-500 text-amber-500"
                          />
                        ) : null}
                        <span className="max-w-[40%] shrink-0 truncate rounded-full bg-muted px-2 py-0.5 text-[0.7rem] font-medium text-muted-foreground">
                          {hit.matchedIn === "category" ? (
                            <Highlighted text={hit.category} query={q} />
                          ) : (
                            hit.category
                          )}
                        </span>
                      </div>
                      {hit.snippet ? (
                        <p
                          dir={hit.isLtr ? "ltr" : "rtl"}
                          className="mt-0.5 line-clamp-2 text-[0.8rem] leading-snug break-words text-muted-foreground"
                        >
                          {hit.matchedIn === "text" ? (
                            <Highlighted text={hit.snippet} query={q} />
                          ) : (
                            hit.snippet
                          )}
                        </p>
                      ) : null}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      ) : null}
    </div>
  );
}
