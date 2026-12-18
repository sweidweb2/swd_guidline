"use client";

import { useMemo, useState } from "react";
import {
  BookOpenTextIcon,
  ListFilterIcon,
  PlusIcon,
  SearchXIcon,
} from "lucide-react";

import {
  ALL_CATEGORIES,
  CategoryTabs,
  countByCategory,
} from "@/components/media/category-tabs";
import { Masonry } from "@/components/media/masonry";
import { ResearchCard } from "@/components/researches/research-card";
import { ResearchCardActions } from "@/components/researches/research-card-actions";
import { ResearchFormDialog } from "@/components/researches/research-form-dialog";
import { ResearchSearch } from "@/components/researches/research-search";
import { ResearchStarButton } from "@/components/researches/research-star-button";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { RESEARCH_LIMITS } from "@/constants/researches";
import {
  matchesTitleOrCategory,
  researchCategories,
} from "@/lib/researches/text";
import type { ResearchSearchResponse, ResearchSummary } from "@/types/research";

/**
 * Rough height / width of a card, to balance the masonry columns: cover
 * (16:10) when there is one, plus title, excerpt and footer lines.
 */
function estimateHeightRatio(research: ResearchSummary): number {
  const cover = research.imageUrl ? 0.62 : 0.12;
  const titleLines = research.title.length > 38 ? 2 : 1;
  const excerptLines = research.excerpt
    ? Math.min(3, Math.ceil(research.excerpt.length / 48))
    : 0;
  return cover + 0.22 + titleLines * 0.09 + excerptLines * 0.07;
}

/**
 * Category dropdown beside the search; shares its value with the category
 * tabs, so either one filters the cards.
 */
function CategorySelect({
  categories,
  counts,
  total,
  value,
  onChange,
}: {
  categories: string[];
  counts: Record<string, number>;
  total: number;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger
        aria-label="Filter by category"
        className="h-11 w-full shrink-0 *:data-[slot=select-value]:flex-1 sm:h-10 sm:w-52"
      >
        <ListFilterIcon className="text-muted-foreground" />
        {/* Show just the name in the trigger (items also carry counts). */}
        <SelectValue>
          <span className="truncate">
            {value === ALL_CATEGORIES ? "All categories" : value}
          </span>
        </SelectValue>
      </SelectTrigger>
      <SelectContent position="popper" align="start" className="max-h-80">
        <SelectItem value={ALL_CATEGORIES} className="*:[span]:last:flex-1">
          All categories
          <span className="ml-auto pl-3 text-xs text-muted-foreground tabular-nums">
            {total}
          </span>
        </SelectItem>
        {categories.map((category) => (
          <SelectItem
            key={category}
            value={category}
            className="*:[span]:last:flex-1"
          >
            <span className="truncate">{category}</span>
            <span className="ml-auto pl-3 text-xs text-muted-foreground tabular-nums">
              {counts[category] ?? 0}
            </span>
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

/**
 * The researches grid: search (with the results dropdown), category tabs and
 * cards. Typing filters the cards by title / category; when nothing matches
 * there, the cards found by the full-text search are shown instead.
 * `editable` adds "New research" and the card menus.
 */
export function ResearchesWorkspace({
  researches,
  editable = false,
}: {
  researches: ResearchSummary[];
  editable?: boolean;
}) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState(ALL_CATEGORIES);
  const [deep, setDeep] = useState<ResearchSearchResponse | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  // Optimistic stars so starred cards jump to the front at once.
  const [stars, setStars] = useState<Record<string, boolean>>({});

  const all = useMemo(
    () =>
      researches
        .map((r) => ({ ...r, isStarred: stars[r.id] ?? r.isStarred }))
        .sort(
          (a, b) =>
            Number(b.isStarred) - Number(a.isStarred) ||
            b.updatedAt.localeCompare(a.updatedAt),
        ),
    [researches, stars],
  );
  const categories = useMemo(
    () => researchCategories(researches),
    [researches],
  );
  const active = categories.includes(category) ? category : ALL_CATEGORIES;
  const inCategory =
    active === ALL_CATEGORIES
      ? all
      : all.filter((r) => r.category.trim() === active);

  const q = query.trim();
  const byTitle = q
    ? inCategory.filter((r) => matchesTitleOrCategory(r, q))
    : inCategory;
  // Nothing in titles / categories: fall back to the full-text matches.
  const deepIds =
    q && byTitle.length === 0 && deep?.mode === "text" && deep.query === q
      ? new Set(deep.results.map((r) => r.id))
      : null;
  const shown = deepIds ? inCategory.filter((r) => deepIds.has(r.id)) : byTitle;

  const atLimit = researches.length >= RESEARCH_LIMITS.maxResearches;

  if (researches.length === 0) {
    return (
      <>
        <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed px-6 py-16 text-center">
          <BookOpenTextIcon className="size-8 text-muted-foreground" />
          <p className="font-medium text-foreground">No researches yet</p>
          <p className="max-w-sm text-sm text-muted-foreground">
            {editable
              ? "Write down what you learn: formatted notes, highlights, markdown and a cover image."
              : "Switch to Edit mode to write your first research."}
          </p>
          {editable ? (
            <Button className="mt-2" onClick={() => setCreateOpen(true)}>
              <PlusIcon />
              New research
            </Button>
          ) : null}
        </div>
        {editable ? (
          <ResearchFormDialog open={createOpen} onOpenChange={setCreateOpen} />
        ) : null}
      </>
    );
  }

  return (
    <div className="flex min-w-0 flex-col gap-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 flex-1 flex-col gap-3 sm:flex-row sm:items-center">
          <ResearchSearch
            value={query}
            onChange={setQuery}
            onResults={setDeep}
          />
          {categories.length > 1 ? (
            <CategorySelect
              categories={categories}
              counts={countByCategory(researches)}
              total={researches.length}
              value={active}
              onChange={setCategory}
            />
          ) : null}
        </div>
        {editable ? (
          <Button
            onClick={() => setCreateOpen(true)}
            disabled={atLimit}
            title={
              atLimit
                ? `You can have at most ${RESEARCH_LIMITS.maxResearches} researches`
                : undefined
            }
            className="min-h-11 sm:min-h-9"
          >
            <PlusIcon />
            New research
          </Button>
        ) : null}
      </div>

      {categories.length > 1 ? (
        <CategoryTabs
          categories={categories}
          counts={countByCategory(researches)}
          total={researches.length}
          value={active}
          onChange={setCategory}
        />
      ) : null}

      {q ? (
        <p className="-mt-1 text-sm text-muted-foreground" aria-live="polite">
          {deepIds
            ? `No title or category matches “${q}” — showing ${shown.length} found in the text.`
            : `${shown.length} ${shown.length === 1 ? "research matches" : "researches match"} “${q}”.`}
        </p>
      ) : null}

      {shown.length === 0 ? (
        <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed px-6 py-12 text-center">
          <SearchXIcon className="size-7 text-muted-foreground" />
          <p className="text-sm text-muted-foreground">
            {q
              ? "No researches match your search here."
              : "No researches in this category."}
          </p>
        </div>
      ) : (
        <Masonry
          key={`${active}-${q}`}
          items={shown.map((research) => ({
            key: research.id,
            heightRatio: estimateHeightRatio(research),
            node: (
              <ResearchCard
                research={research}
                query={deepIds ? "" : q}
                star={
                  <ResearchStarButton
                    id={research.id}
                    title={research.title}
                    starred={research.isStarred}
                    onChange={(starred) =>
                      setStars((s) => ({ ...s, [research.id]: starred }))
                    }
                  />
                }
                actions={
                  editable ? <ResearchCardActions research={research} /> : null
                }
              />
            ),
          }))}
        />
      )}

      {editable ? (
        <ResearchFormDialog
          open={createOpen}
          onOpenChange={setCreateOpen}
          categories={categories}
        />
      ) : null}
    </div>
  );
}
