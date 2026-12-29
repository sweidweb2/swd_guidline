"use client";

import { useRouter } from "nextjs-toploader/app";

import { deleteResearch } from "@/actions/researches";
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
import { publicPath } from "@/constants/routes";
import { useActionToast } from "@/hooks/use-action-toast";

/** Confirm + delete a research (with its cover and documents). */
export function ResearchDeleteDialog({
  id,
  title,
  open,
  onOpenChange,
  /** Go back to the list afterwards (from the details page). */
  backToList = false,
}: {
  id: string;
  title: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  backToList?: boolean;
}) {
  const router = useRouter();
  const { pending, run } = useActionToast();

  return (
    <AlertDialog
      open={open}
      onOpenChange={(next) => !pending && onOpenChange(next)}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle className="break-words">
            Delete “{title}”?
          </AlertDialogTitle>
          <AlertDialogDescription>
            This research, its cover image and its documents are removed for
            good.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={pending}>Cancel</AlertDialogCancel>
          <AlertDialogAction
            loading={pending}
            className="bg-destructive text-white hover:bg-destructive/90"
            onClick={(event) => {
              event.preventDefault();
              run(() => deleteResearch(id), {
                success: "Research deleted",
                onSuccess: () => {
                  onOpenChange(false);
                  if (backToList) router.push(publicPath("researches"));
                  else router.refresh();
                },
              });
            }}
          >
            {pending ? "Deleting…" : "Delete"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
