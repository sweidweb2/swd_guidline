"use client";

import { useState } from "react";
import {
  ChevronDownIcon,
  DownloadIcon,
  ExternalLinkIcon,
  FilesIcon,
} from "lucide-react";
import { toast } from "sonner";

import {
  createResearchDocument,
  createResearchDocumentUpload,
  deleteResearchDocument,
  discardResearchDocumentUpload,
  getResearchDocumentUrl,
  renameResearchDocument,
} from "@/actions/research-documents";
import {
  FileUploader,
  type FileUploadConfig,
} from "@/components/files/file-uploader";
import { FileRowMenu } from "@/components/files/file-row-menu";
import { FileIconTile } from "@/components/pricing-files/file-icon";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { DOCUMENT_ACCEPT } from "@/constants/documents";
import {
  isViewableDocument,
  RESEARCH_DOCUMENT_LIMITS,
  RESEARCH_DOCUMENT_TYPES_LABEL,
  RESEARCH_DOCUMENTS_BUCKET,
} from "@/constants/research-documents";
import { useFileLink } from "@/hooks/use-file-link";
import { formatBytes } from "@/lib/format-bytes";
import { cn } from "@/lib/utils";
import type { ResearchDocument } from "@/types/research-document";
import { checkDocumentFile } from "@/validations/document";

const CONFIG: FileUploadConfig = {
  bucket: RESEARCH_DOCUMENTS_BUCKET,
  accept: DOCUMENT_ACCEPT,
  typesLabel: RESEARCH_DOCUMENT_TYPES_LABEL,
  limits: RESEARCH_DOCUMENT_LIMITS,
  owner: "research",
  noun: "document",
  check: (file) => {
    const problem = checkDocumentFile(file);
    return problem ? `“${file.name}”: ${problem}` : null;
  },
};

const dateFormat = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
});

/** Matches the page's `lg:` breakpoint, where the sidebar exists. */
const SIDEBAR_QUERY = "(min-width: 1024px)";

/**
 * A research's documents, beside its text. A PDF or text file opens right
 * here under its name; other types (and every type on small screens, whose
 * browsers can't show PDFs in a page) open in a new tab. `editable` adds
 * uploading, renaming and deleting.
 */
export function ResearchDocuments({
  researchId,
  documents,
  editable = false,
}: {
  researchId: string;
  documents: ResearchDocument[];
  editable?: boolean;
}) {
  const { busy, go } = useFileLink(getResearchDocumentUrl);
  /** The document shown in the page; url null while its link is made. */
  const [viewing, setViewing] = useState<{
    id: string;
    url: string | null;
  } | null>(null);

  async function show(doc: ResearchDocument) {
    if (
      !isViewableDocument(doc.name) ||
      !window.matchMedia(SIDEBAR_QUERY).matches
    ) {
      go(doc, "open");
      return;
    }
    if (viewing?.id === doc.id) {
      setViewing(null);
      return;
    }
    setViewing({ id: doc.id, url: null });
    const result = await getResearchDocumentUrl(doc.id, "view");
    const ok = result.status === "success";
    if (!ok) toast.error(result.message);
    // Ignored when another document was picked meanwhile.
    setViewing((current) =>
      current?.id !== doc.id
        ? current
        : ok
          ? { ...current, url: result.url }
          : null,
    );
  }

  return (
    <section aria-label="Documents">
      <div className="mb-3 flex items-baseline justify-between gap-3">
        <h2 className="font-heading text-lg font-semibold text-foreground">
          Documents
        </h2>
        <span className="text-sm text-muted-foreground tabular-nums">
          {editable
            ? `${documents.length}/${RESEARCH_DOCUMENT_LIMITS.maxFiles}`
            : documents.length}
        </span>
      </div>

      {editable ? (
        <div className="mb-3">
          <FileUploader
            config={CONFIG}
            fileCount={documents.length}
            steps={{
              prepare: (file) =>
                createResearchDocumentUpload({ researchId, ...file }),
              confirm: (upload) =>
                createResearchDocument({ researchId, ...upload }),
              discard: (path) =>
                discardResearchDocumentUpload({ researchId, path }),
            }}
          />
        </div>
      ) : null}

      {documents.length === 0 ? (
        <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed px-6 py-8 text-center">
          <FilesIcon className="size-7 text-muted-foreground" />
          <p className="text-sm font-medium text-foreground">
            No documents yet
          </p>
        </div>
      ) : (
        <ul className="divide-y divide-border/70 overflow-hidden rounded-xl border border-border bg-card">
          {documents.map((doc) => {
            const open = viewing?.id === doc.id;
            const viewable = isViewableDocument(doc.name);
            return (
              <li key={doc.id}>
                <div className="flex items-center gap-3 p-3 transition-colors hover:bg-muted/40">
                  <FileIconTile name={doc.name} className="size-10" />
                  <button
                    type="button"
                    onClick={() => void show(doc)}
                    aria-expanded={viewable ? open : undefined}
                    title={doc.name}
                    className="group min-w-0 flex-1 rounded-sm text-left focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
                  >
                    <span className="line-clamp-2 text-sm font-medium [overflow-wrap:anywhere] text-foreground underline-offset-4 group-hover:underline">
                      {doc.name}
                    </span>
                    <span className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground tabular-nums">
                      {formatBytes(doc.size)} ·{" "}
                      {dateFormat.format(new Date(doc.createdAt))}
                      {viewable ? (
                        <ChevronDownIcon
                          aria-hidden
                          className={cn(
                            "hidden size-3.5 transition-transform lg:block",
                            open && "rotate-180",
                          )}
                        />
                      ) : null}
                    </span>
                  </button>
                  <div className="flex shrink-0 items-center">
                    {(["open", "download"] as const).map((mode) => {
                      const working = busy === `${doc.id}:${mode}`;
                      const Icon =
                        mode === "open" ? ExternalLinkIcon : DownloadIcon;
                      const label =
                        mode === "open" ? "Open in a new tab" : "Download";
                      return (
                        <Button
                          key={mode}
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="size-9"
                          title={label}
                          aria-label={`${label}: ${doc.name}`}
                          aria-busy={working}
                          disabled={working}
                          onClick={() => go(doc, mode)}
                        >
                          {working ? <Spinner /> : <Icon />}
                        </Button>
                      );
                    })}
                    {editable ? (
                      <FileRowMenu
                        file={doc}
                        noun="Document"
                        onRename={renameResearchDocument}
                        onDelete={deleteResearchDocument}
                      />
                    ) : null}
                  </div>
                </div>
                {open ? (
                  <div className="hidden h-[70dvh] border-t bg-muted/40 lg:block">
                    {viewing.url ? (
                      <iframe
                        // PDF viewers: fit the width, no thumbnails panel.
                        src={`${viewing.url}#navpanes=0&view=FitH`}
                        title={doc.name}
                        referrerPolicy="no-referrer"
                        className="size-full"
                      />
                    ) : (
                      <div className="flex size-full items-center justify-center">
                        <Spinner className="size-5" />
                      </div>
                    )}
                  </div>
                ) : null}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
