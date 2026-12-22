"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import { EllipsisVerticalIcon, PencilIcon, Trash2Icon } from "lucide-react";
import { useRouter } from "nextjs-toploader/app";

import { deletePricing } from "@/actions/pricings";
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
import type { FreelanceProjectOption } from "@/types/freelance-project";
import type { MyPricing } from "@/types/my-pricing";

// Loaded the first time the dialog opens (keeps forms out of the page bundle).
const PricingFormDialog = dynamic(
  () =>
    import("@/components/pricings/pricing-form-dialog").then(
      (m) => m.PricingFormDialog,
    ),
  { loading: () => null },
);

/** ⋮ menu on a pricing card in edit mode: edit / delete. */
export function PricingActions({
  pricing,
  projects,
}: {
  pricing: MyPricing;
  projects: FreelanceProjectOption[];
}) {
  const router = useRouter();
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const { pending, run } = useActionToast();

  function onDelete() {
    run(() => deletePricing(pricing.id), {
      success: "Pricing deleted",
      onSuccess: () => {
        setDeleteOpen(false);
        router.refresh();
      },
    });
  }

  return (
    <>
      <DropdownMenu modal={false}>
        <DropdownMenuTrigger asChild>
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label={`Actions for ${pricing.projectName}`}
            className="size-9 bg-background/90 shadow-sm backdrop-blur"
          >
            <EllipsisVerticalIcon />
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
        <PricingFormDialog
          open={editOpen}
          onOpenChange={setEditOpen}
          pricing={pricing}
          projects={projects}
        />
      ) : null}

      <AlertDialog
        open={deleteOpen}
        onOpenChange={(next) => !pending && setDeleteOpen(next)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete “{pricing.projectName}”?</AlertDialogTitle>
            <AlertDialogDescription>
              This pricing and its files are removed for good.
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
