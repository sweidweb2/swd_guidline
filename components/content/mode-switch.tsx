"use client";

import { useState, type ReactNode } from "react";
import { EyeIcon, PencilLineIcon } from "lucide-react";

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
}: {
  edit: ReactNode;
  preview: ReactNode;
  editActions?: ReactNode;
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
