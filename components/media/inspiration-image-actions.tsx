"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import { EllipsisIcon, PencilIcon, Trash2Icon } from "lucide-react";
import { useRouter } from "nextjs-toploader/app";

import { deleteInspirationImage } from "@/actions/inspiration-images";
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
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useActionToast } from "@/hooks/use-action-toast";
import type { InspirationImage } from "@/types/inspiration-image";

// Loaded the first time the dialog opens (keeps forms out of the page bundle).
const InspirationImageFormDialog = dynamic(
  () =>
    import("@/components/media/inspiration-image-form-dialog").then(
      (m) => m.InspirationImageFormDialog,
    ),
  { loading: () => null },
);

/** Edit / delete menu shown on an image tile in edit mode. */
export function InspirationImageActions({
  image,
  categories,
}: {
  image: InspirationImage;
  categories: string[];
}) {
  const router = useRouter();
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const { pending, run } = useActionToast();

  function onDelete() {
    run(() => deleteInspirationImage(image.id), {
      success: "Image deleted",
      onSuccess: () => {
        setDeleteOpen(false);
        router.refresh();
      },
    });
  }

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label={`Actions for ${image.category} image`}
            className="size-9 bg-background/90 shadow-sm backdrop-blur"
          >
            <EllipsisIcon />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onSelect={() => setEditOpen(true)}>
            <PencilIcon />
            Edit
          </DropdownMenuItem>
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
        <InspirationImageFormDialog
          open={editOpen}
          onOpenChange={setEditOpen}
          categories={categories}
          image={image}
        />
      ) : null}

      <AlertDialog
        open={deleteOpen}
        onOpenChange={(next) => !pending && setDeleteOpen(next)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this image?</AlertDialogTitle>
            <AlertDialogDescription>
              The image and its file are removed for good.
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
    </>
  );
}
