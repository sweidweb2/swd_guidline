"use client";

import { useState } from "react";
import { Trash2Icon } from "lucide-react";

import { ResearchDeleteDialog } from "@/components/researches/research-delete-dialog";
import { ResearchStarButton } from "@/components/researches/research-star-button";
import { Button } from "@/components/ui/button";
import type { Research } from "@/types/research";

/** Star (always) and Delete (Edit mode) on a research's page. */
export function ResearchDetailActions({
  research,
  editable,
}: {
  research: Research;
  editable: boolean;
}) {
  const [deleteOpen, setDeleteOpen] = useState(false);

  return (
    <div className="flex items-center gap-2">
      <ResearchStarButton
        id={research.id}
        title={research.title}
        starred={research.isStarred}
        className="shadow-none"
      />
      {editable ? (
        <>
          <Button
            variant="outline"
            onClick={() => setDeleteOpen(true)}
            className="text-destructive hover:text-destructive"
          >
            <Trash2Icon />
            Delete
          </Button>
          <ResearchDeleteDialog
            id={research.id}
            title={research.title}
            open={deleteOpen}
            onOpenChange={setDeleteOpen}
            backToList
          />
        </>
      ) : null}
    </div>
  );
}
