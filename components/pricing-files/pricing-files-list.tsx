"use client";

import { useState, useTransition } from "react";
import {
  DownloadIcon,
  EllipsisVerticalIcon,
  ExternalLinkIcon,
  FolderOpenIcon,
  PencilIcon,
  Trash2Icon,
} from "lucide-react";
import { useRouter } from "nextjs-toploader/app";
import { toast } from "sonner";

import { deletePricingFile, getPricingFileUrl } from "@/actions/pricing-files";
import { FileIconTile } from "@/components/pricing-files/file-icon";
import { RenameFileDialog } from "@/components/pricing-files/rename-file-dialog";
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
import { Spinner } from "@/components/ui/spinner";
import { formatBytes } from "@/constants/pricing-files";
import { useActionToast } from "@/hooks/use-action-toast";
import type { PricingFile } from "@/types/pricing-file";

const dateFormat = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
});

/** Opens or downloads a file through a short-lived signed URL. */
function useFileLink() {
  const [busy, setBusy] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  function go(file: PricingFile, mode: "open" | "download") {
    // Open the tab now (inside the click) so popup blockers allow it.
    const tab = mode === "open" ? window.open("", "_blank") : null;
    setBusy(`${file.id}:${mode}`);
    startTransition(async () => {
      const result = await getPricingFileUrl(file.id, mode);
      setBusy(null);
      if (result.status !== "success") {
        tab?.close();
        toast.error(result.message);
        return;
      }
      if (tab) {
        tab.opener = null;
        tab.location.href = result.url;
      } else {
        const a = document.createElement("a");
        a.href = result.url;
        a.rel = "noopener";
        document.body.append(a);
        a.click();
        a.remove();
      }
    });
  }

  return { busy, go };
}

function FileRowMenu({ file }: { file: PricingFile }) {
  const router = useRouter();
  const [renameOpen, setRenameOpen] = useState(false);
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
            aria-label={`More actions for ${file.name}`}
            className="size-9"
          >
            <EllipsisVerticalIcon />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onSelect={() => setRenameOpen(true)}>
            <PencilIcon />
            Rename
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

      <RenameFileDialog
        key={renameOpen ? "open" : "closed"}
        file={file}
        open={renameOpen}
        onOpenChange={setRenameOpen}
      />

      <AlertDialog
        open={deleteOpen}
        onOpenChange={(next) => !pending && setDeleteOpen(next)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="break-all">
              Delete “{file.name}”?
            </AlertDialogTitle>
            <AlertDialogDescription>
              The file ({formatBytes(file.size)}) is removed from storage for
              good.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={pending}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              loading={pending}
              onClick={(event) => {
                event.preventDefault();
                run(() => deletePricingFile(file.id), {
                  success: "File deleted",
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

/** A pricing's files. `editable` adds rename / delete. */
export function PricingFilesList({
  files,
  editable = false,
}: {
  files: PricingFile[];
  editable?: boolean;
}) {
  const { busy, go } = useFileLink();

  if (files.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed px-6 py-14 text-center">
        <FolderOpenIcon className="size-8 text-muted-foreground" />
        <p className="font-medium text-foreground">No files yet</p>
        <p className="max-w-sm text-sm text-muted-foreground">
          {editable
            ? "Upload quotes, contracts, specs or mockups for this project."
            : "Switch to Edit mode to upload the first one."}
        </p>
      </div>
    );
  }

  return (
    <ul className="divide-y divide-border/70 overflow-hidden rounded-xl border border-border/80 bg-card dark:border-white/[0.08]">
      {files.map((file) => (
        <li
          key={file.id}
          className="flex items-center gap-3 px-3 py-3 transition-colors hover:bg-muted/40 sm:gap-4 sm:px-4"
        >
          <FileIconTile name={file.name} />
          <div className="min-w-0 flex-1">
            <button
              type="button"
              onClick={() => go(file, "open")}
              className="block max-w-full truncate text-left text-sm font-medium text-foreground underline-offset-4 hover:underline focus-visible:underline focus-visible:outline-none sm:text-base"
              title={file.name}
            >
              {file.name}
            </button>
            <p className="mt-0.5 text-xs text-muted-foreground tabular-nums">
              {formatBytes(file.size)} · Added{" "}
              {dateFormat.format(new Date(file.createdAt))}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-0.5">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="hidden size-9 sm:inline-flex"
              aria-label={`Open ${file.name}`}
              aria-busy={busy === `${file.id}:open`}
              disabled={busy === `${file.id}:open`}
              onClick={() => go(file, "open")}
            >
              {busy === `${file.id}:open` ? <Spinner /> : <ExternalLinkIcon />}
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="size-9"
              aria-label={`Download ${file.name}`}
              aria-busy={busy === `${file.id}:download`}
              disabled={busy === `${file.id}:download`}
              onClick={() => go(file, "download")}
            >
              {busy === `${file.id}:download` ? <Spinner /> : <DownloadIcon />}
            </Button>
            {editable ? <FileRowMenu file={file} /> : null}
          </div>
        </li>
      ))}
    </ul>
  );
}
