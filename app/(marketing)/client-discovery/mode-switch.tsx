"use client";

import type { ReactNode } from "react";
import { EyeIcon, PencilLineIcon } from "lucide-react";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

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
  return (
    <Tabs defaultValue="edit" className="mt-4 gap-0">
      <div className="sticky top-[57px] z-20 -mx-4 flex items-center justify-between gap-2 border-b border-border/60 bg-background/85 px-4 py-2.5 backdrop-blur sm:-mx-6 sm:px-6">
        <p className="min-w-0 text-xs text-muted-foreground">
          Admin
          <span className="hidden sm:inline">
            {" "}
            · Preview shows saved content
          </span>
        </p>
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
