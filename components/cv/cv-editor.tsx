"use client";

import dynamic from "next/dynamic";
import { useState, useTransition } from "react";
import {
  ArrowDownIcon,
  ArrowUpIcon,
  PencilIcon,
  PlusIcon,
  Trash2Icon,
} from "lucide-react";
import { useRouter } from "nextjs-toploader/app";
import { toast } from "sonner";

import { deleteCv, deleteCvSection, moveCvSection } from "@/actions/cv";
import { BarPortal } from "@/components/content/bar-slot";
import { CvActionsMenu } from "@/components/cv/cv-actions-menu";
import { CvPageCount } from "@/components/cv/cv-pages";
import { CvSectionForm } from "@/components/cv/cv-section-form";
import { CvHeader, CvSectionHeading } from "@/components/cv/cv-view";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { CV_SECTION_LIMITS } from "@/constants/cv";
import { publicPath } from "@/constants/routes";
import { useActionToast } from "@/hooks/use-action-toast";
import type { Cv, CvSection } from "@/types/cv";

// Loaded the first time the dialog opens (keeps forms out of the page bundle).
const CvFormDialog = dynamic(
  () => import("@/components/cv/cv-form-dialog").then((m) => m.CvFormDialog),
  { loading: () => null },
);

type Editing = { kind: "new" } | { kind: "section"; id: string } | null;

/** Edit mode of a CV: details, delete, and add / edit / delete sections. */
export function CvEditor({ cv }: { cv: Cv }) {
  const router = useRouter();
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [editing, setEditing] = useState<Editing>(null);
  const { pending, run } = useActionToast();
  const full = cv.sections.length >= CV_SECTION_LIMITS.maxSections;

  function onDeleteCv() {
    run(() => deleteCv(cv.id), {
      success: "CV deleted",
      onSuccess: () => {
        setDeleteOpen(false);
        router.push(publicPath("cv"));
      },
    });
  }

  function addSection() {
    setEditing({ kind: "new" });
    requestAnimationFrame(() =>
      document
        .getElementById("cv-new-section")
        ?.scrollIntoView({ behavior: "smooth", block: "center" }),
    );
  }

  return (
    <div className="mt-6">
      {/* Phones show icon-only buttons so all four fit on one line. */}
      <BarPortal>
        <CvPageCount cv={cv} className="mr-1 hidden lg:inline" />
        <CvActionsMenu
          cv={cv}
          onEditDetails={() => setDetailsOpen(true)}
          onDelete={() => setDeleteOpen(true)}
        />
        <Button
          size="sm"
          onClick={addSection}
          disabled={full || editing?.kind === "new"}
          aria-label="Add section"
          title="Add section"
          className="min-h-11 min-w-11 sm:min-h-8 sm:min-w-0"
        >
          <PlusIcon />
          <span className="hidden sm:inline">Add section</span>
        </Button>
      </BarPortal>

      <CvHeader cv={cv} />

      <div className="mt-8 grid gap-4">
        {cv.sections.map((section) =>
          editing?.kind === "section" && editing.id === section.id ? (
            <CvSectionForm
              key={section.id}
              cvId={cv.id}
              section={section}
              onDone={() => setEditing(null)}
            />
          ) : (
            <SectionItem
              key={section.id}
              section={section}
              total={cv.sections.length}
              onEdit={() => setEditing({ kind: "section", id: section.id })}
            />
          ),
        )}

        {editing?.kind === "new" ? (
          <div id="cv-new-section">
            <CvSectionForm cvId={cv.id} onDone={() => setEditing(null)} />
          </div>
        ) : (
          <button
            type="button"
            onClick={addSection}
            disabled={full}
            className="flex min-h-20 items-center justify-center gap-2 rounded-xl border-2 border-dashed border-border text-sm font-medium text-muted-foreground transition-colors hover:border-primary/70 hover:bg-primary/[0.04] hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none disabled:pointer-events-none disabled:opacity-50"
          >
            <PlusIcon className="size-4 text-primary" />
            {full
              ? `Section limit reached (${CV_SECTION_LIMITS.maxSections})`
              : cv.sections.length === 0
                ? "Add your first section"
                : "Add section"}
          </button>
        )}
      </div>

      {detailsOpen ? (
        <CvFormDialog
          open={detailsOpen}
          onOpenChange={setDetailsOpen}
          cv={cv}
        />
      ) : null}

      <AlertDialog
        open={deleteOpen}
        onOpenChange={(next) => !pending && setDeleteOpen(next)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete “{cv.name}”?</AlertDialogTitle>
            <AlertDialogDescription>
              The CV and all {cv.sections.length}{" "}
              {cv.sections.length === 1 ? "section" : "sections"} in it are
              removed for good.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={pending}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              loading={pending}
              onClick={(event) => {
                event.preventDefault();
                onDeleteCv();
              }}
              className="bg-destructive text-white hover:bg-destructive/90"
            >
              {pending ? "Deleting…" : "Delete CV"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function SectionItem({
  section,
  total,
  onEdit,
}: {
  section: CvSection;
  /** Number of sections in the CV (for the down arrow). */
  total: number;
  onEdit: () => void;
}) {
  const router = useRouter();
  const [confirm, setConfirm] = useState(false);
  const { pending, run } = useActionToast();
  const [moving, startMove] = useTransition();
  const [direction, setDirection] = useState<"up" | "down">("up");

  function move(position: number) {
    setDirection(position < section.order ? "up" : "down");
    startMove(async () => {
      const result = await moveCvSection(section.id, position);
      if (result.status !== "success") {
        toast.error(result.message);
        return;
      }
      router.refresh();
    });
  }

  function onDelete() {
    run(() => deleteCvSection(section.id), {
      success: "Section deleted",
      onSuccess: () => {
        setConfirm(false);
        router.refresh();
      },
    });
  }

  return (
    <section className="group rounded-xl border border-border bg-card/60 p-4 sm:p-5">
      <CvSectionHeading
        actions={
          <>
            <span
              title="Display order"
              className="mr-1 inline-flex h-7 min-w-7 items-center justify-center rounded-md bg-muted px-2 text-xs font-semibold text-foreground tabular-nums"
            >
              <span className="sr-only">Order </span>#{section.order}
            </span>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => move(section.order - 1)}
              loading={moving && direction === "up"}
              disabled={moving || section.order <= 1}
              aria-label={`Move ${section.name} up`}
              title="Move up"
              className="size-11 sm:size-8"
            >
              <ArrowUpIcon />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => move(section.order + 1)}
              loading={moving && direction === "down"}
              disabled={moving || section.order >= total}
              aria-label={`Move ${section.name} down`}
              title="Move down"
              className="size-11 sm:size-8"
            >
              <ArrowDownIcon />
            </Button>
            <span aria-hidden className="mx-1 h-5 w-px bg-border" />
            <Button
              variant="ghost"
              size="icon"
              onClick={onEdit}
              aria-label={`Edit ${section.name}`}
              title="Edit section"
              className="size-11 sm:size-8"
            >
              <PencilIcon />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setConfirm(true)}
              aria-label={`Delete ${section.name}`}
              title="Delete section"
              className="size-11 text-destructive hover:text-destructive sm:size-8"
            >
              <Trash2Icon />
            </Button>
          </>
        }
      >
        {section.name}
      </CvSectionHeading>
      {section.body ? (
        <div
          className="rich-text mt-3 text-foreground"
          dangerouslySetInnerHTML={{ __html: section.body }}
        />
      ) : (
        <p className="mt-3 text-sm text-muted-foreground italic">
          No content yet — click edit to write this section.
        </p>
      )}

      <AlertDialog
        open={confirm}
        onOpenChange={(next) => !pending && setConfirm(next)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete “{section.name}”?</AlertDialogTitle>
            <AlertDialogDescription>
              This section and its content are removed for good.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={pending}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              loading={pending}
              onClick={(event) => {
                event.preventDefault();
                onDelete();
              }}
              className="bg-destructive text-white hover:bg-destructive/90"
            >
              {pending ? "Deleting…" : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}
