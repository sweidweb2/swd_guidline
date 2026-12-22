"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import { CloudUploadIcon, DownloadIcon, FolderOpenIcon } from "lucide-react";

import { getDocumentUrl } from "@/actions/documents";
import { DocumentActions } from "@/components/documents/document-actions";
import {
  ALL_CATEGORIES,
  CategoryTabs,
  countByCategory,
} from "@/components/media/category-tabs";
import { FileIconTile } from "@/components/pricing-files/file-icon";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { DOCUMENT_LIMITS } from "@/constants/documents";
import { useFileLink } from "@/hooks/use-file-link";
import { formatBytes } from "@/lib/format-bytes";
import type { DocumentResource } from "@/types/document";

// Loaded the first time the dialog opens (keeps forms out of the page bundle).
const DocumentUploadDialog = dynamic(
  () =>
    import("@/components/documents/document-upload-dialog").then(
      (m) => m.DocumentUploadDialog,
    ),
  { loading: () => null },
);

const dateFormat = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
});

/** Documents as wrapping square cards, filterable by category. `editable` adds upload / edit / delete. */
export function DocumentsBoard({
  documents,
  categories,
  editable = false,
}: {
  documents: DocumentResource[];
  categories: string[];
  editable?: boolean;
}) {
  const { busy, go } = useFileLink(getDocumentUrl);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [category, setCategory] = useState(ALL_CATEGORIES);
  // A category can disappear after an edit/delete: fall back to All.
  const active = categories.includes(category) ? category : ALL_CATEGORIES;
  const shown =
    active === ALL_CATEGORIES
      ? documents
      : documents.filter((doc) => doc.category.trim() === active);
  const remaining = DOCUMENT_LIMITS.maxDocuments - documents.length;

  return (
    <div className="flex flex-col gap-5">
      {editable ? (
        <button
          type="button"
          onClick={() => setUploadOpen(true)}
          disabled={remaining <= 0}
          className="group flex w-full flex-col items-center gap-2 rounded-xl border-2 border-dashed border-border bg-card/40 px-6 py-8 text-center transition-colors hover:border-primary/70 hover:bg-primary/[0.04] focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none disabled:pointer-events-none disabled:opacity-50"
        >
          <span className="flex size-11 items-center justify-center rounded-full bg-primary text-primary-foreground transition-transform duration-300 group-hover:scale-110">
            <CloudUploadIcon className="size-5" />
          </span>
          <span className="font-heading text-sm font-semibold text-foreground">
            Add documents
          </span>
          <span className="text-xs text-muted-foreground">
            {remaining <= 0
              ? `The page is full (${DOCUMENT_LIMITS.maxDocuments})`
              : "Pick a category, then upload one or more files"}
          </span>
        </button>
      ) : null}

      {categories.length > 1 ? (
        <CategoryTabs
          categories={categories}
          counts={countByCategory(documents)}
          total={documents.length}
          value={active}
          onChange={setCategory}
        />
      ) : null}

      {documents.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed px-6 py-14 text-center">
          <FolderOpenIcon className="size-8 text-muted-foreground" />
          <p className="font-medium text-foreground">No documents yet</p>
          {editable ? null : (
            <p className="max-w-sm text-sm text-muted-foreground">
              Switch to Edit mode to upload the first one.
            </p>
          )}
        </div>
      ) : (
        <ul className="flex flex-wrap gap-3 sm:gap-4">
          {shown.map((doc) => {
            const opening = busy === `${doc.id}:open`;
            const downloading = busy === `${doc.id}:download`;
            return (
              <li
                key={doc.id}
                className="relative flex aspect-square w-[calc(50%-0.375rem)] flex-col rounded-xl border border-border bg-card p-3 transition-colors focus-within:border-primary/60 hover:border-primary/60 hover:bg-muted/40 sm:w-48"
              >
                <div className="flex items-start justify-between gap-1">
                  <FileIconTile name={doc.name} />
                  {/* Above the name button, which covers the whole card. */}
                  <div className="relative z-10 -mt-1 -mr-1 flex items-center">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="size-8"
                      aria-label={`Download ${doc.name}`}
                      aria-busy={downloading}
                      disabled={downloading}
                      onClick={() => go(doc, "download")}
                    >
                      {downloading ? <Spinner /> : <DownloadIcon />}
                    </Button>
                    {editable ? (
                      <DocumentActions document={doc} categories={categories} />
                    ) : null}
                  </div>
                </div>
                <div className="mt-auto grid min-w-0 gap-1.5 pt-2">
                  <button
                    type="button"
                    dir="auto"
                    onClick={() => go(doc, "open")}
                    aria-busy={opening}
                    disabled={opening}
                    title={doc.name}
                    className="cursor-pointer text-start text-sm leading-snug font-medium text-foreground after:absolute after:inset-0 after:rounded-xl focus-visible:outline-none focus-visible:after:ring-3 focus-visible:after:ring-ring/50"
                  >
                    <span className="line-clamp-2 break-words">{doc.name}</span>
                  </button>
                  <Badge variant="secondary" className="max-w-full">
                    <span className="truncate">{doc.category}</span>
                  </Badge>
                  <p className="truncate text-[0.7rem] text-muted-foreground tabular-nums">
                    {formatBytes(doc.size)} ·{" "}
                    {dateFormat.format(new Date(doc.createdAt))}
                  </p>
                </div>
                {opening ? (
                  <span className="absolute inset-0 flex items-center justify-center rounded-xl bg-card/70">
                    <Spinner className="size-5" />
                  </span>
                ) : null}
              </li>
            );
          })}
        </ul>
      )}

      {uploadOpen ? (
        <DocumentUploadDialog
          onClose={() => setUploadOpen(false)}
          categories={categories}
          defaultCategory={active === ALL_CATEGORIES ? "" : active}
          remaining={remaining}
        />
      ) : null}
    </div>
  );
}
