"use client";

import { Activity, useState, type ReactNode } from "react";
import Link from "next/link";
import { ArrowLeftIcon, PencilLineIcon } from "lucide-react";

import { BackLink } from "@/components/content/back-link";
import { BarSlotContext } from "@/components/content/bar-slot";
import { useViewMode } from "@/components/content/view-mode";
import type { ViewMode } from "@/constants/view-mode";

/**
 * Shows a page's editor or its visitor view, following the global admin
 * view mode (navbar toggle).
 * Only the active view is rendered: Preview mounts only while it's shown,
 * and the editor mounts the first time Edit is chosen. After that the editor
 * stays alive inside a hidden <Activity>, so unsaved edits survive a switch
 * to Preview (which shows saved content) without the cost of two live trees
 * on every page load.
 * Edit mode gets a sticky bar with the back link and `editActions`.
 * Until the browser has read the saved mode, `initialMode` (read from the
 * same cookie on the server) decides, so the first paint is already the
 * right view and nothing swaps after load.
 */
export function ModeSwitchClient({
  edit,
  preview,
  editActions,
  back,
  initialMode,
}: {
  edit: ReactNode;
  preview: ReactNode;
  editActions?: ReactNode;
  back?: { href: string; label: string };
  initialMode: ViewMode;
}) {
  const { mode, ready, isAdmin } = useViewMode();
  const editing = (ready || !isAdmin ? mode : initialMode) === "edit";
  // Where edit-mode page actions (like a page's Save) render, via BarPortal.
  const [slot, setSlot] = useState<HTMLDivElement | null>(null);
  // Mount the editor on first use, then keep it (and its drafts) around.
  const [editMounted, setEditMounted] = useState(editing);
  if (editing && !editMounted) setEditMounted(true);

  return (
    <>
      {editMounted ? (
        <Activity mode={editing ? "visible" : "hidden"}>
          <div>
            <div className="sticky top-[57px] z-20 -mx-4 flex items-center justify-between gap-2 border-b border-border/60 bg-background/85 px-4 py-2.5 backdrop-blur sm:-mx-6 sm:px-6">
              <div className="flex min-w-0 items-center gap-3">
                {back ? (
                  <Link
                    href={back.href}
                    aria-label={`Back to ${back.label}`}
                    title={`Back to ${back.label}`}
                    className="-ml-2 inline-flex size-11 shrink-0 items-center justify-center gap-1.5 rounded-lg text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none sm:h-9 sm:w-auto sm:px-2"
                  >
                    <ArrowLeftIcon className="size-4" />
                    <span className="hidden max-w-[14rem] truncate sm:inline">
                      {back.label}
                    </span>
                  </Link>
                ) : null}
                {back ? (
                  <span
                    aria-hidden
                    className="hidden h-5 w-px bg-border sm:block"
                  />
                ) : null}
                <p className="inline-flex min-w-0 items-center gap-1.5 truncate text-xs font-medium text-foreground">
                  <PencilLineIcon
                    aria-hidden
                    className="size-3.5 text-primary"
                  />
                  Editing
                  <span className="hidden font-normal text-muted-foreground lg:inline">
                    · switch to Preview in the navbar to see the saved page
                  </span>
                </p>
              </div>
              <div ref={setSlot} className="flex shrink-0 items-center gap-2">
                {editActions}
              </div>
            </div>
            <BarSlotContext.Provider value={slot}>
              {edit}
            </BarSlotContext.Provider>
          </div>
        </Activity>
      ) : null}

      {editing ? null : (
        <div>
          {back ? <BackLink href={back.href}>{back.label}</BackLink> : null}
          {preview}
        </div>
      )}
    </>
  );
}
