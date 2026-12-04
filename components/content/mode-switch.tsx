"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { ArrowLeftIcon, PencilLineIcon } from "lucide-react";

import { BackLink } from "@/components/content/back-link";
import { BarSlotContext } from "@/components/content/bar-slot";
import { useViewMode } from "@/components/content/view-mode";
import { cn } from "@/lib/utils";

/**
 * Shows a page's editor or its visitor view, following the global admin
 * view mode (navbar toggle). Both stay mounted, so unsaved edits survive a
 * switch to Preview (which shows saved content).
 * Edit mode gets a sticky bar with the back link and `editActions`.
 */
export function ModeSwitch({
  edit,
  preview,
  editActions,
  back,
}: {
  edit: ReactNode;
  preview: ReactNode;
  editActions?: ReactNode;
  back?: { href: string; label: string };
}) {
  const { mode } = useViewMode();
  const editing = mode === "edit";
  // Where edit-mode page actions (like a page's Save) render, via BarPortal.
  const [slot, setSlot] = useState<HTMLDivElement | null>(null);

  return (
    <>
      <div className={cn(!editing && "hidden")}>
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
              <PencilLineIcon aria-hidden className="size-3.5 text-primary" />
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
        <BarSlotContext.Provider value={slot}>{edit}</BarSlotContext.Provider>
      </div>

      <div className={cn(editing && "hidden")}>
        {back ? <BackLink href={back.href}>{back.label}</BackLink> : null}
        {preview}
      </div>
    </>
  );
}
