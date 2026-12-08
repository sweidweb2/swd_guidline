"use client";

import {
  CodeIcon,
  EllipsisVerticalIcon,
  FileTextIcon,
  LoaderCircleIcon,
  PencilIcon,
  Trash2Icon,
} from "lucide-react";

import { useCvExport } from "@/components/cv/cv-export-menu";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { Cv } from "@/types/cv";

/** ⋮ menu in the CV edit bar: edit details, export, delete. */
export function CvActionsMenu({
  cv,
  onEditDetails,
  onDelete,
}: {
  cv: Cv;
  onEditDetails: () => void;
  onDelete: () => void;
}) {
  const { busy, run, measurer } = useCvExport(cv);

  return (
    <>
      {measurer}
      <DropdownMenu modal={false}>
        <DropdownMenuTrigger asChild>
          <Button
            variant="outline"
            size="icon"
            aria-label="CV actions"
            title="CV actions"
            className="size-11 sm:size-8"
          >
            {busy ? (
              <LoaderCircleIcon className="animate-spin" />
            ) : (
              <EllipsisVerticalIcon />
            )}
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-52">
          <DropdownMenuItem onSelect={onEditDetails}>
            <PencilIcon />
            Edit details
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuLabel className="text-xs font-normal text-muted-foreground">
            Export
          </DropdownMenuLabel>
          <DropdownMenuItem
            disabled={busy !== null}
            onSelect={() => void run("pdf")}
          >
            <FileTextIcon />
            {busy === "pdf" ? "Exporting PDF…" : "Export as PDF"}
          </DropdownMenuItem>
          <DropdownMenuItem
            disabled={busy !== null}
            onSelect={() => void run("html")}
          >
            <CodeIcon />
            Export as HTML
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem variant="destructive" onSelect={onDelete}>
            <Trash2Icon />
            Delete CV
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </>
  );
}
