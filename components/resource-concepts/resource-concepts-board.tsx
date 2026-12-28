"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import { LightbulbIcon, PlusIcon } from "lucide-react";

import {
  ALL_CATEGORIES,
  CategoryTabs,
  countByCategory,
} from "@/components/media/category-tabs";
import { ResourceConceptActions } from "@/components/resource-concepts/resource-concept-actions";
import { ResourceConceptDialog } from "@/components/resource-concepts/resource-concept-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { RESOURCE_CONCEPT_LIMITS } from "@/constants/resource-concepts";
import type { ResourceConcept } from "@/types/resource-concept";

// Loaded the first time the form opens (keeps forms out of the page bundle).
const ResourceConceptFormDialog = dynamic(
  () =>
    import("@/components/resource-concepts/resource-concept-form-dialog").then(
      (m) => m.ResourceConceptFormDialog,
    ),
  { loading: () => null },
);

/** Concepts as cards, filterable by category. `editable` adds create / edit / delete. */
export function ResourceConceptsBoard({
  concepts,
  categories,
  editable = false,
}: {
  concepts: ResourceConcept[];
  categories: string[];
  editable?: boolean;
}) {
  const [creating, setCreating] = useState(false);
  const [viewingId, setViewingId] = useState<string | null>(null);
  const [category, setCategory] = useState(ALL_CATEGORIES);
  // A category can disappear after an edit/delete: fall back to All.
  const active = categories.includes(category) ? category : ALL_CATEGORIES;
  const shown =
    active === ALL_CATEGORIES
      ? concepts
      : concepts.filter((concept) => concept.category === active);
  const viewing = concepts.find((concept) => concept.id === viewingId);
  const full = concepts.length >= RESOURCE_CONCEPT_LIMITS.maxConcepts;

  return (
    <section aria-label="Concepts" className="flex flex-col gap-5">
      {editable ? (
        <Button
          type="button"
          onClick={() => setCreating(true)}
          disabled={full}
          className="min-h-11 w-full sm:min-h-8 sm:w-auto sm:self-end"
        >
          <PlusIcon />
          {full
            ? `The page is full (${RESOURCE_CONCEPT_LIMITS.maxConcepts})`
            : "New concept"}
        </Button>
      ) : null}

      {categories.length > 1 ? (
        <CategoryTabs
          categories={categories}
          counts={countByCategory(concepts)}
          total={concepts.length}
          value={active}
          onChange={setCategory}
        />
      ) : null}

      {concepts.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed px-6 py-14 text-center">
          <LightbulbIcon className="size-8 text-muted-foreground" />
          <p className="font-medium text-foreground">No concepts yet</p>
          <p className="max-w-sm text-sm text-muted-foreground">
            {editable
              ? "Add the first one with its category and explanation."
              : "Switch to Edit mode to add the first one."}
          </p>
        </div>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3">
          {shown.map((concept) => (
            <li
              key={concept.id}
              className="relative flex min-w-0 flex-col gap-2 rounded-xl border border-border bg-card p-4 transition-colors focus-within:border-primary/60 hover:border-primary/60 hover:bg-muted/40"
            >
              <div className="flex min-h-8 items-center justify-between gap-2">
                <Badge variant="secondary" className="max-w-full min-w-0">
                  <span className="truncate">{concept.category}</span>
                </Badge>
                {editable ? (
                  // Above the name button, which covers the whole card.
                  <div className="relative z-10 -my-1 -mr-2">
                    <ResourceConceptActions
                      concept={concept}
                      categories={categories}
                    />
                  </div>
                ) : null}
              </div>
              <h2 className="min-w-0">
                <button
                  type="button"
                  dir="auto"
                  onClick={() => setViewingId(concept.id)}
                  aria-haspopup="dialog"
                  className="w-full cursor-pointer text-start font-heading text-base font-semibold text-foreground after:absolute after:inset-0 after:rounded-xl focus-visible:outline-none focus-visible:after:ring-3 focus-visible:after:ring-ring/50"
                >
                  <span className="line-clamp-2 [overflow-wrap:anywhere]">
                    {concept.name}
                  </span>
                </button>
              </h2>
              <p
                dir="auto"
                className="line-clamp-3 text-sm [overflow-wrap:anywhere] text-muted-foreground"
              >
                {concept.explanation}
              </p>
            </li>
          ))}
        </ul>
      )}

      {viewing ? (
        <ResourceConceptDialog
          concept={viewing}
          onClose={() => setViewingId(null)}
        />
      ) : null}
      {creating ? (
        <ResourceConceptFormDialog
          categories={categories}
          defaultCategory={active === ALL_CATEGORIES ? "" : active}
          onClose={() => setCreating(false)}
        />
      ) : null}
    </section>
  );
}
