"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { ArrowLeftIcon, EyeIcon, PencilLineIcon } from "lucide-react";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

/**
 * Admin-only Edit / Preview switch in a sticky bar under the navbar. Both
 * panels stay mounted so unsaved edits survive a trip to Preview (which
 * shows saved content). `editActions` render in the bar in Edit mode only.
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
  /** Back link shown at the left of the sticky bar (icon-only on mobile). */
  back?: { href: string; label: string };
}) {
  const [mode, setMode] = useState("edit");

  return (
    <Tabs
      value={mode}
      onValueChange={setMode}
      className={back ? "gap-0" : "mt-4 gap-0"}
    >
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
            <span aria-hidden className="hidden h-5 w-px bg-border lg:block" />
          ) : null}
          <p
            className={
              back
                ? "hidden min-w-0 truncate text-xs text-muted-foreground lg:block"
                : "min-w-0 text-xs text-muted-foreground"
            }
          >
            Admin
            <span className="hidden sm:inline">
              {" "}
              · Preview shows saved content
            </span>
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {mode === "edit" ? editActions : null}
          <TabsList aria-label="Page mode" className="h-11 sm:h-9">
            <TabsTrigger value="edit" className="min-h-9 px-3 sm:min-h-7">
              <PencilLineIcon />
              Edit
            </TabsTrigger>
            <TabsTrigger value="preview" className="min-h-9 px-3 sm:min-h-7">
              <EyeIcon />
              Preview
            </TabsTrigger>
          </TabsList>
        </div>
      </div>

      <TabsContent
        value="edit"
        forceMount
        className="data-[state=inactive]:hidden"
      >
        {edit}
      </TabsContent>
      <TabsContent
        value="preview"
        forceMount
        className="data-[state=inactive]:hidden"
      >
        {preview}
      </TabsContent>
    </Tabs>
  );
}
