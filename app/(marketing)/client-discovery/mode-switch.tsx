"use client";

import { useState, type ReactNode } from "react";
import { EyeIcon, PencilLineIcon, PlusIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

import { ADD_PHASE_EVENT } from "./events";

/**
 * Admin-only Edit / Preview switch. Both panels stay mounted so unsaved
 * edits survive a trip to Preview. Preview shows saved content.
 */
export function ModeSwitch({
  edit,
  preview,
}: {
  edit: ReactNode;
  preview: ReactNode;
}) {
  const [mode, setMode] = useState("edit");

  return (
    <Tabs value={mode} onValueChange={setMode} className="mt-4 gap-0">
      <div className="sticky top-[57px] z-20 -mx-4 flex items-center justify-between gap-2 border-b border-border/60 bg-background/85 px-4 py-2.5 backdrop-blur sm:-mx-6 sm:px-6">
        <p className="min-w-0 text-xs text-muted-foreground">
          Admin
          <span className="hidden sm:inline">
            {" "}
            · Preview shows saved content
          </span>
        </p>
        <div className="flex shrink-0 items-center gap-2">
          {mode === "edit" ? (
            <Button
              type="button"
              variant="outline"
              onClick={() => window.dispatchEvent(new Event(ADD_PHASE_EVENT))}
              aria-label="Add phase"
              title="Add phase"
              className="size-11 bg-background px-0 sm:h-9 sm:w-auto sm:px-3"
            >
              <PlusIcon />
              <span className="hidden sm:inline">Add phase</span>
            </Button>
          ) : null}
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
