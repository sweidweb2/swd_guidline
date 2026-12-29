"use client";

import { DownloadIcon, ExternalLinkIcon, FolderOpenIcon } from "lucide-react";

import {
  deletePricingFile,
  getPricingFileUrl,
  renamePricingFile,
} from "@/actions/pricing-files";
import { FileRowMenu } from "@/components/files/file-row-menu";
import { FileIconTile } from "@/components/pricing-files/file-icon";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { formatBytes } from "@/lib/format-bytes";
import { useFileLink } from "@/hooks/use-file-link";
import type { PricingFile } from "@/types/pricing-file";

const dateFormat = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
});

/** A pricing's files. `editable` adds rename / delete. */
export function PricingFilesList({
  files,
  editable = false,
}: {
  files: PricingFile[];
  editable?: boolean;
}) {
  const { busy, go } = useFileLink(getPricingFileUrl);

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
    <ul className="divide-y divide-border/70 overflow-hidden rounded-xl border border-border bg-card">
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
            {editable ? (
              <FileRowMenu
                file={file}
                onRename={renamePricingFile}
                onDelete={deletePricingFile}
              />
            ) : null}
          </div>
        </li>
      ))}
    </ul>
  );
}
