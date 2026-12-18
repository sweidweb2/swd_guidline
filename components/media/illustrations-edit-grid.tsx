"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import { PlusIcon } from "lucide-react";

import { IllustrationActions } from "@/components/media/illustration-actions";
import { IllustrationCard } from "@/components/media/illustration-card";
import { IllustrationRecolorDialog } from "@/components/media/illustration-recolor-dialog";
import { ILLUSTRATIONS_GRID } from "@/components/media/illustrations-grid";
import type { Illustration } from "@/types/illustration";

// Loaded the first time the dialog opens (keeps forms out of the page bundle).
const IllustrationFormDialog = dynamic(
  () =>
    import("@/components/media/illustration-form-dialog").then(
      (m) => m.IllustrationFormDialog,
    ),
  { loading: () => null },
);

/** Edit-mode grid: the add placeholder first, then editable cards. */
export function IllustrationsEditGrid({
  illustrations,
}: {
  illustrations: Illustration[];
}) {
  const [createOpen, setCreateOpen] = useState(false);

  return (
    <>
      <ul className={ILLUSTRATIONS_GRID}>
        <li className="flex">
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="group flex aspect-square w-full flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed border-border bg-card/40 p-4 text-center transition-[border-color,background-color] duration-300 ease-out hover:border-primary/70 hover:bg-primary/[0.04] focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
          >
            <span className="flex size-11 items-center justify-center rounded-full bg-primary text-primary-foreground transition-transform duration-300 group-hover:scale-110">
              <PlusIcon className="size-5" />
            </span>
            <span className="grid gap-0.5">
              <span className="font-heading text-sm font-semibold text-foreground">
                Add illustration
              </span>
              <span className="text-xs text-muted-foreground">
                Name + SVG code
              </span>
            </span>
          </button>
        </li>
        {illustrations.map((illustration) => (
          <li key={illustration.id} className="flex">
            <IllustrationCard
              illustration={illustration}
              actions={<IllustrationActions illustration={illustration} />}
              tools={<IllustrationRecolorDialog illustration={illustration} />}
            />
          </li>
        ))}
      </ul>
      {createOpen ? (
        <IllustrationFormDialog
          key={`open-${illustrations.length}`}
          open={createOpen}
          onOpenChange={setCreateOpen}
        />
      ) : null}
    </>
  );
}
