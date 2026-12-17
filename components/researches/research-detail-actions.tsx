"use client";

import { useEffect, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { useRouter } from "nextjs-toploader/app";
import { PencilIcon, Trash2Icon } from "lucide-react";

import { ResearchDeleteDialog } from "@/components/researches/research-delete-dialog";
import { ResearchFormDialog } from "@/components/researches/research-form-dialog";
import { ResearchStarButton } from "@/components/researches/research-star-button";
import { Button } from "@/components/ui/button";
import type { Research } from "@/types/research";

/**
 * Star / Edit / Delete on a research's page. `?edit=1` (from a card's Edit
 * menu item) opens the editor straight away.
 */
export function ResearchDetailActions({
  research,
  categories,
  editable,
}: {
  research: Research;
  categories: string[];
  editable: boolean;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const wantsEdit = editable && params.get("edit") === "1";
  const [editOpen, setEditOpen] = useState(wantsEdit);
  const [deleteOpen, setDeleteOpen] = useState(false);

  // Drop ?edit=1 so a refresh doesn't reopen the editor.
  useEffect(() => {
    if (wantsEdit) router.replace(pathname, { scroll: false });
  }, [wantsEdit, pathname, router]);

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
          <Button variant="outline" onClick={() => setEditOpen(true)}>
            <PencilIcon />
            Edit
          </Button>
          <Button
            variant="outline"
            size="icon"
            aria-label={`Delete ${research.title}`}
            onClick={() => setDeleteOpen(true)}
            className="text-destructive hover:text-destructive"
          >
            <Trash2Icon />
          </Button>
          <ResearchFormDialog
            open={editOpen}
            onOpenChange={setEditOpen}
            research={research}
            categories={categories}
          />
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
