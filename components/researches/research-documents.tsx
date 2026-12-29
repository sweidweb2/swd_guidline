"use client";

import { DownloadIcon, EyeIcon, FilesIcon } from "lucide-react";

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
  RESEARCH_DOCUMENT_LIMITS,
  RESEARCH_DOCUMENT_TYPES_LABEL,
  RESEARCH_DOCUMENTS_BUCKET,
} from "@/constants/research-documents";
import { useFileLink } from "@/hooks/use-file-link";
import { formatBytes } from "@/lib/format-bytes";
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

const ACTIONS = [
  { mode: "open", label: "Preview", Icon: EyeIcon },
  { mode: "download", label: "Download", Icon: DownloadIcon },
] as const;

/**
 * A research's documents as cards, beside its text. Preview opens the file in
 * a new tab. `editable` adds uploading, renaming and deleting.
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
        <ul className="grid gap-3">
          {documents.map((doc) => (
            <li
              key={doc.id}
              className="rounded-xl border border-border bg-card p-3"
            >
              <div className="flex items-start gap-3">
                <FileIconTile name={doc.name} />
                <div className="min-w-0 flex-1 self-center">
                  <p
                    title={doc.name}
                    className="line-clamp-2 text-sm font-medium [overflow-wrap:anywhere] text-foreground"
                  >
                    {doc.name}
                  </p>
                  <p className="mt-0.5 text-xs text-muted-foreground tabular-nums">
                    {formatBytes(doc.size)} ·{" "}
                    {dateFormat.format(new Date(doc.createdAt))}
                  </p>
                </div>
                {editable ? (
                  <FileRowMenu
                    file={doc}
                    noun="Document"
                    onRename={renameResearchDocument}
                    onDelete={deleteResearchDocument}
                  />
                ) : null}
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2">
                {ACTIONS.map(({ mode, label, Icon }) => {
                  const working = busy === `${doc.id}:${mode}`;
                  return (
                    <Button
                      key={mode}
                      type="button"
                      variant="outline"
                      className="min-h-11 sm:min-h-9"
                      aria-label={`${label} ${doc.name}`}
                      aria-busy={working}
                      disabled={working}
                      onClick={() => go(doc, mode)}
                    >
                      {working ? <Spinner /> : <Icon />}
                      {label}
                    </Button>
                  );
                })}
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
