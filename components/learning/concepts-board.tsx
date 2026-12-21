"use client";

import dynamic from "next/dynamic";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useOptimistic,
  useRef,
  useState,
  useTransition,
  type KeyboardEvent,
  type PointerEvent,
} from "react";
import { GraduationCapIcon, PlusIcon } from "lucide-react";
import { toast } from "sonner";

import { moveConcept } from "@/actions/concepts";
import {
  ConceptCard,
  type ConceptCardHandlers,
} from "@/components/learning/concept-card";
import { ConceptResourcesDialog } from "@/components/learning/concept-resources-dialog";
import { preloadRichTextEditor } from "@/components/rich-text/rich-text-editor";
import { Button } from "@/components/ui/button";
import { CONCEPT_LIMITS } from "@/constants/concepts";
import { preloadConceptResources } from "@/hooks/use-concept-resources";
import { moveItem, withPositions } from "@/lib/concepts/reorder";
import { cn } from "@/lib/utils";
import type { ConceptSummary } from "@/types/concept";

// Loaded the first time the form opens (keeps forms out of the page bundle).
const ConceptFormDialog = dynamic(
  () =>
    import("@/components/learning/concept-form-dialog").then(
      (m) => m.ConceptFormDialog,
    ),
  { loading: () => null },
);

/** Pixels from the window edge where a drag scrolls the page. */
const EDGE = 64;
const EDGE_SPEED = 14;

type Drag = { id: string; over: number };

/**
 * The concepts as small cards that wrap into rows. A title opens the
 * resources modal. In edit mode each card also has a drag handle (pointer,
 * touch or arrow keys) and an edit button; a move shows at once (optimistic)
 * and is saved in the background — on failure the list snaps back and a
 * toast explains why.
 */
export function ConceptsBoard({
  concepts,
  editable = false,
}: {
  concepts: ConceptSummary[];
  editable?: boolean;
}) {
  const [optimistic, setOptimistic] = useOptimistic(
    concepts,
    (_current, next: ConceptSummary[]) => next,
  );
  const [, startTransition] = useTransition();

  const [drag, setDrag] = useState<Drag | null>(null);
  const [viewingId, setViewingId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [announcement, setAnnouncement] = useState("");

  const listRef = useRef<HTMLUListElement>(null);
  const dragRef = useRef<Drag | null>(null);
  const latest = useRef(optimistic);
  // The grip to focus again after a keyboard move re-renders the list.
  const refocusId = useRef<string | null>(null);

  // While dragging, the dragged card is shown at the hovered position.
  const shown = useMemo(() => {
    if (!drag) return optimistic;
    const from = optimistic.findIndex((c) => c.id === drag.id);
    return from < 0
      ? optimistic
      : withPositions(moveItem(optimistic, from, drag.over));
  }, [optimistic, drag]);

  useLayoutEffect(() => {
    latest.current = optimistic;
  }, [optimistic]);

  useLayoutEffect(() => {
    const id = refocusId.current;
    if (!id) return;
    refocusId.current = null;
    const grip = listRef.current?.querySelector<HTMLElement>(
      `[data-grip-id="${id}"]`,
    );
    if (grip && document.activeElement !== grip) grip.focus();
  }, [shown]);

  const commitMove = useCallback(
    (id: string, to: number) => {
      const list = latest.current;
      const from = list.findIndex((c) => c.id === id);
      if (from < 0) return;
      const target = Math.min(Math.max(to, 0), list.length - 1);
      if (target === from) return;

      const next = withPositions(moveItem(list, from, target));
      latest.current = next;
      setAnnouncement(
        `${list[from]?.name ?? "Concept"} moved to position ${target + 1} of ${list.length}`,
      );
      startTransition(async () => {
        setOptimistic(next);
        const result = await moveConcept(id, target + 1);
        // On failure the optimistic order is dropped when this ends, so the
        // saved order comes back.
        if (result.status !== "success") toast.error(result.message);
      });
    },
    [setOptimistic],
  );

  const setDragState = useCallback((next: Drag | null) => {
    dragRef.current = next;
    setDrag(next);
  }, []);

  // Window listeners while dragging: the grip itself moves in the DOM as
  // the list reorders, so it can't rely on keeping pointer capture.
  const dragging = drag !== null;
  useEffect(() => {
    if (!dragging) return;

    function onMove(event: globalThis.PointerEvent) {
      const current = dragRef.current;
      if (!current) return;
      if (event.clientY < EDGE) window.scrollBy(0, -EDGE_SPEED);
      else if (event.clientY > window.innerHeight - EDGE) {
        window.scrollBy(0, EDGE_SPEED);
      }
      const card = document
        .elementFromPoint(event.clientX, event.clientY)
        ?.closest<HTMLElement>("[data-concept-index]");
      if (!card || !listRef.current?.contains(card)) return;
      const over = Number(card.dataset.conceptIndex);
      if (Number.isInteger(over) && over !== current.over) {
        setDragState({ ...current, over });
      }
    }
    function onUp() {
      const current = dragRef.current;
      setDragState(null);
      if (current) commitMove(current.id, current.over);
    }
    function onCancel() {
      setDragState(null);
    }
    function onKey(event: globalThis.KeyboardEvent) {
      if (event.key === "Escape") onCancel();
    }

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onCancel);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onCancel);
      window.removeEventListener("keydown", onKey);
    };
  }, [dragging, commitMove, setDragState]);

  const handlers = useMemo<ConceptCardHandlers>(
    () => ({
      onOpen: (id) => setViewingId(id),
      onEdit: (id) => {
        preloadRichTextEditor();
        setEditingId(id);
      },
      onPreload: (id) => {
        const concept = latest.current.find((c) => c.id === id);
        if (concept) preloadConceptResources(concept.id, concept.updatedAt);
      },
      onGripPointerDown: (event: PointerEvent<HTMLButtonElement>, id) => {
        if (event.button !== 0 || !event.isPrimary) return;
        event.preventDefault(); // no text selection while dragging
        const from = latest.current.findIndex((c) => c.id === id);
        if (from >= 0) setDragState({ id, over: from });
      },
      onGripKeyDown: (event: KeyboardEvent<HTMLButtonElement>, id) => {
        const list = latest.current;
        const from = list.findIndex((c) => c.id === id);
        if (from < 0) return;
        const to =
          event.key === "ArrowLeft" || event.key === "ArrowUp"
            ? from - 1
            : event.key === "ArrowRight" || event.key === "ArrowDown"
              ? from + 1
              : event.key === "Home"
                ? 0
                : event.key === "End"
                  ? list.length - 1
                  : null;
        if (to === null) return;
        event.preventDefault();
        if (to < 0 || to >= list.length) return;
        refocusId.current = id;
        commitMove(id, to);
      },
    }),
    [commitMove, setDragState],
  );

  const viewing = viewingId
    ? (optimistic.find((c) => c.id === viewingId) ?? null)
    : null;
  const editing = editingId
    ? (optimistic.find((c) => c.id === editingId) ?? null)
    : null;
  const full = optimistic.length >= CONCEPT_LIMITS.maxConcepts;

  return (
    <section aria-label="Concepts">
      {editable ? (
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-muted-foreground">
            {optimistic.length > 1
              ? "Drag a card by its handle (or focus it and use the arrow keys) to reorder."
              : "Click a title to open its resources."}
          </p>
          <Button
            type="button"
            onClick={() => {
              preloadRichTextEditor();
              setCreating(true);
            }}
            onPointerEnter={preloadRichTextEditor}
            disabled={full}
            title={
              full
                ? `You can have at most ${CONCEPT_LIMITS.maxConcepts} concepts`
                : undefined
            }
            className="min-h-11 w-full sm:min-h-8 sm:w-auto"
          >
            <PlusIcon />
            New concept
          </Button>
        </div>
      ) : null}

      {shown.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed px-6 py-16 text-center">
          <GraduationCapIcon className="size-8 text-muted-foreground" />
          <p className="font-medium text-foreground">No concepts yet</p>
          <p className="max-w-sm text-sm text-muted-foreground">
            {editable
              ? "Add the first concept you want to learn, with its resources."
              : "Concepts you add in Edit mode show up here."}
          </p>
        </div>
      ) : (
        <ul
          ref={listRef}
          className={cn(
            "flex flex-wrap items-start gap-2 sm:gap-3",
            dragging && "cursor-grabbing select-none",
          )}
        >
          {shown.map((concept, index) => (
            <ConceptCard
              key={concept.id}
              concept={concept}
              index={index}
              total={shown.length}
              editable={editable}
              dragging={drag?.id === concept.id}
              handlers={handlers}
            />
          ))}
        </ul>
      )}

      <p aria-live="polite" className="sr-only">
        {announcement}
      </p>

      {viewing ? (
        <ConceptResourcesDialog
          key={viewing.id}
          concept={viewing}
          open
          onOpenChange={(open) => !open && setViewingId(null)}
          onEdit={
            editable
              ? () => {
                  preloadRichTextEditor();
                  setViewingId(null);
                  setEditingId(viewing.id);
                }
              : undefined
          }
        />
      ) : null}

      {editable && (creating || editing) ? (
        <ConceptFormDialog
          key={editing ? `edit-${editing.id}` : "create"}
          open
          onOpenChange={(open) => {
            if (open) return;
            setCreating(false);
            setEditingId(null);
          }}
          concept={editing ?? undefined}
          conceptCount={optimistic.length}
        />
      ) : null}
    </section>
  );
}
