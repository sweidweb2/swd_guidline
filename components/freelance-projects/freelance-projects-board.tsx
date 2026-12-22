"use client";

import dynamic from "next/dynamic";
import { useMemo, useState } from "react";
import { BriefcaseBusinessIcon, PlusIcon } from "lucide-react";

import { deleteFreelanceProject } from "@/actions/freelance-projects";
import {
  FreelanceProjectCard,
  type FreelanceProjectCardHandlers,
} from "@/components/freelance-projects/freelance-project-card";
import { FreelanceProjectPreviewDialog } from "@/components/freelance-projects/freelance-project-preview-dialog";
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
import { FREELANCE_PROJECT_LIMITS } from "@/constants/freelance-projects";
import { useActionToast } from "@/hooks/use-action-toast";
import type { FreelanceProject } from "@/types/freelance-project";

// Loaded the first time the form opens (keeps forms out of the page bundle).
const FreelanceProjectFormDialog = dynamic(
  () =>
    import("@/components/freelance-projects/freelance-project-form-dialog").then(
      (m) => m.FreelanceProjectFormDialog,
    ),
  { loading: () => null },
);

type FormState = { mode: "create" } | { mode: "edit"; id: string } | null;

/**
 * Freelance projects as cards. A project's name opens its details; in edit
 * mode cards also have edit and delete buttons, and there is a New project
 * button.
 */
export function FreelanceProjectsBoard({
  projects,
  today,
  editable = false,
}: {
  projects: FreelanceProject[];
  /** YYYY-MM-DD (from the server, so server and client agree). */
  today: string;
  editable?: boolean;
}) {
  const [viewingId, setViewingId] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const { pending: deleting, run } = useActionToast();

  const handlers = useMemo<FreelanceProjectCardHandlers>(
    () => ({
      onOpen: (id) => setViewingId(id),
      onEdit: (id) => setForm({ mode: "edit", id }),
      onDelete: (id) => setDeletingId(id),
    }),
    [],
  );

  const byId = (id: string | null) =>
    id ? (projects.find((p) => p.id === id) ?? null) : null;
  const viewing = byId(viewingId);
  const editing = form?.mode === "edit" ? byId(form.id) : null;
  const toDelete = byId(deletingId);
  const full = projects.length >= FREELANCE_PROJECT_LIMITS.maxRows;

  function confirmDelete() {
    if (!toDelete) return;
    run(() => deleteFreelanceProject(toDelete.id), {
      success: "Project deleted",
      onSuccess: () => setDeletingId(null),
    });
  }

  return (
    <section aria-label="Freelance projects">
      {editable ? (
        <div className="mb-4 flex justify-end">
          <Button
            type="button"
            onClick={() => setForm({ mode: "create" })}
            disabled={full}
            title={
              full
                ? `You can have at most ${FREELANCE_PROJECT_LIMITS.maxRows} projects`
                : undefined
            }
            className="min-h-11 w-full sm:min-h-8 sm:w-auto"
          >
            <PlusIcon />
            New project
          </Button>
        </div>
      ) : null}

      {projects.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed px-6 py-16 text-center">
          <BriefcaseBusinessIcon className="size-8 text-muted-foreground" />
          <p className="font-medium text-foreground">No projects yet</p>
          <p className="max-w-sm text-sm text-muted-foreground">
            {editable
              ? "Add your first freelance project: the client, the dates and the links."
              : "Projects you add in Edit mode show up here."}
          </p>
        </div>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2 sm:gap-4 xl:grid-cols-3">
          {projects.map((project) => (
            <FreelanceProjectCard
              key={project.id}
              project={project}
              today={today}
              editable={editable}
              handlers={handlers}
            />
          ))}
        </ul>
      )}

      {viewing ? (
        <FreelanceProjectPreviewDialog
          key={viewing.id}
          project={viewing}
          today={today}
          onOpenChange={(open) => !open && setViewingId(null)}
          onEdit={
            editable
              ? () => {
                  setViewingId(null);
                  setForm({ mode: "edit", id: viewing.id });
                }
              : undefined
          }
        />
      ) : null}

      {editable && (form?.mode === "create" || editing) ? (
        <FreelanceProjectFormDialog
          key={editing ? `edit-${editing.id}` : "create"}
          project={editing ?? undefined}
          today={today}
          onOpenChange={(open) => !open && setForm(null)}
        />
      ) : null}

      {editable ? (
        <AlertDialog
          open={toDelete !== null}
          onOpenChange={(open) => !open && !deleting && setDeletingId(null)}
        >
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>
                Delete “{toDelete?.name ?? "project"}”?
              </AlertDialogTitle>
              <AlertDialogDescription>
                The project and its details are removed for good.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel disabled={deleting}>Cancel</AlertDialogCancel>
              <AlertDialogAction
                loading={deleting}
                onClick={(event) => {
                  event.preventDefault();
                  confirmDelete();
                }}
                className="bg-destructive text-white hover:bg-destructive/90"
              >
                {deleting ? "Deleting…" : "Delete"}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      ) : null}
    </section>
  );
}
