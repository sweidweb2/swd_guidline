"use client";

import { memo, type KeyboardEvent, type PointerEvent } from "react";
import { GripVerticalIcon, PencilIcon } from "lucide-react";

import { cn } from "@/lib/utils";
import type { ConceptSummary } from "@/types/concept";

export type ConceptCardHandlers = {
  onOpen: (id: string) => void;
  onEdit: (id: string) => void;
  /** Hover / focus: start loading the concept so its modal opens at once. */
  onPreload: (id: string) => void;
  onGripPointerDown: (
    event: PointerEvent<HTMLButtonElement>,
    id: string,
  ) => void;
  onGripKeyDown: (event: KeyboardEvent<HTMLButtonElement>, id: string) => void;
};

/**
 * A small card that grows with its name (long names wrap): the order, the
 * title (opens the resources modal) and, in edit mode, a drag handle and an
 * edit button.
 */
export const ConceptCard = memo(function ConceptCard({
  concept,
  index,
  total,
  editable,
  dragging,
  handlers,
}: {
  concept: ConceptSummary;
  /** Position in the list as shown (0-based), for drop targeting. */
  index: number;
  total: number;
  editable: boolean;
  /** This card is the one being dragged. */
  dragging: boolean;
  handlers: ConceptCardHandlers;
}) {
  const { id, name, order } = concept;

  return (
    <li data-concept-index={index} className="flex max-w-full min-w-0">
      <div
        className={cn(
          "flex max-w-full min-w-0 items-center gap-1 rounded-xl border border-border bg-card py-1 pr-1 pl-1 shadow-xs transition-[border-color,box-shadow,transform] duration-150 ease-out motion-reduce:transition-none",
          !editable && "pr-2",
          dragging &&
            "relative z-10 scale-[1.04] border-primary shadow-lg ring-2 ring-primary/25",
        )}
      >
        {editable ? (
          <button
            type="button"
            data-grip-id={id}
            aria-roledescription="sortable"
            aria-label={`Move ${name}, position ${order} of ${total}. Drag, or use the arrow keys.`}
            title="Drag to reorder"
            onPointerDown={(event) => handlers.onGripPointerDown(event, id)}
            onKeyDown={(event) => handlers.onGripKeyDown(event, id)}
            className={cn(
              "inline-flex size-11 shrink-0 cursor-grab touch-none items-center justify-center rounded-lg text-muted-foreground transition-colors select-none hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none sm:size-8",
              dragging && "cursor-grabbing bg-muted text-foreground",
            )}
          >
            <GripVerticalIcon className="size-4" />
          </button>
        ) : null}

        <span
          aria-hidden
          className="inline-flex h-6 min-w-6 shrink-0 items-center justify-center rounded-md bg-primary/10 px-1.5 text-xs font-semibold text-primary tabular-nums"
        >
          {order}
        </span>

        <button
          type="button"
          onClick={() => handlers.onOpen(id)}
          onPointerEnter={() => handlers.onPreload(id)}
          onFocus={() => handlers.onPreload(id)}
          aria-label={`${order}. ${name}: open resources`}
          aria-haspopup="dialog"
          className="min-h-11 min-w-0 rounded-md px-1.5 text-left text-sm font-medium text-foreground underline-offset-4 [overflow-wrap:anywhere] transition-colors hover:text-primary hover:underline focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none sm:min-h-8"
        >
          {name}
        </button>

        {editable ? (
          <button
            type="button"
            onClick={() => handlers.onEdit(id)}
            onPointerEnter={() => handlers.onPreload(id)}
            aria-label={`Edit ${name}`}
            title="Edit"
            className="inline-flex size-11 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none sm:size-8"
          >
            <PencilIcon className="size-3.5" />
          </button>
        ) : null}
      </div>
    </li>
  );
});
