"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import { EllipsisVerticalIcon, PencilIcon, Trash2Icon } from "lucide-react";
import { useRouter } from "nextjs-toploader/app";

import { deleteDocument } from "@/actions/documents";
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useActionToast } from "@/hooks/use-action-toast";
import { formatBytes } from "@/lib/format-bytes";
import type { DocumentResource } from "@/types/document";

// Loaded the first time the dialog opens (keeps forms out of the page bundle).
const DocumentEditDialog = dynamic(
  () =>
    import("@/components/documents/document-edit-dialog").then(
      (m) => m.DocumentEditDialog,
    ),
  { loading: () => null },
);

/** Edit / delete menu of a document card in edit mode. */
export function DocumentActions({
  document: doc,
  categories,
}: {
  document: DocumentResource;
  categories: string[];
}) {
  const router = useRouter();
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const { pending, run } = useActionToast();

  return (
    <>
      <DropdownMenu modal={false}>
        <DropdownMenuTrigger asChild>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={`More actions for ${doc.name}`}
            className="size-8"
          >
            <EllipsisVerticalIcon />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onSelect={() => setEditOpen(true)}>
            <PencilIcon />
            Edit
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            variant="destructive"
            onSelect={() => setDeleteOpen(true)}
          >
            <Trash2Icon />
            Delete
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      {editOpen ? (
        <DocumentEditDialog
          document={doc}
          categories={categories}
          onClose={() => setEditOpen(false)}
        />
      ) : null}

      <AlertDialog
        open={deleteOpen}
        onOpenChange={(next) => !pending && setDeleteOpen(next)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="break-all">
              Delete “{doc.name}”?
            </AlertDialogTitle>
            <AlertDialogDescription>
              The file ({formatBytes(doc.size)}) is removed from storage for
              good.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={pending}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              loading={pending}
              onClick={(event) => {
                event.preventDefault();
                run(() => deleteDocument(doc.id), {
                  success: "Document deleted",
                  onSuccess: () => {
                    setDeleteOpen(false);
                    router.refresh();
                  },
                });
              }}
              className="bg-destructive text-white hover:bg-destructive/90"
            >
              {pending ? "Deleting…" : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
