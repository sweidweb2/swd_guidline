"use client";

import { useState } from "react";
import {
  ChevronDownIcon,
  CodeIcon,
  DownloadIcon,
  FileTextIcon,
  LoaderCircleIcon,
} from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useCvPages } from "@/components/cv/cv-pages";
import { splitBody } from "@/lib/cv/blocks";
import { buildCvHtml, buildCvPdfDefinition, cvFileBase } from "@/lib/cv/export";
import { cn } from "@/lib/utils";
import type { Cv } from "@/types/cv";

function downloadBlob(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

/** pdfmake and its fonts load only when a PDF is exported. */
async function exportPdf(cv: Cv, pageStarts: string[] | null) {
  const [{ default: pdfMake }, { default: vfs }, { default: htmlToPdfmake }] =
    await Promise.all([
      import("pdfmake/build/pdfmake"),
      import("pdfmake/build/vfs_fonts"),
      import("html-to-pdfmake"),
    ]);
  pdfMake.addVirtualFileSystem(vfs);
  const definition = buildCvPdfDefinition(
    cv,
    (html) =>
      htmlToPdfmake(html, {
        window,
        removeExtraBlanks: true,
        defaultStyles: {
          // Spacing between blocks is set by buildCvPdfDefinition (5pt,
          // like the on-screen sheets), so the converter adds none.
          p: { margin: [0, 0, 0, 0] },
          ul: { margin: [0, 0, 0, 0] },
          ol: { margin: [0, 0, 0, 0] },
          li: { margin: [0, 0, 0, 0] },
          h1: { margin: [0, 0, 0, 0] },
          h2: { margin: [0, 0, 0, 0] },
          h3: { margin: [0, 0, 0, 0] },
        },
      }),
    // Break pages exactly where the on-screen A4 sheets do.
    { split: splitBody, pageStarts: pageStarts ?? undefined },
  );
  const blob = await pdfMake
    // pdfmake's types don't model every node the HTML converter returns.
    .createPdf(definition as unknown as Parameters<typeof pdfMake.createPdf>[0])
    .getBlob();
  downloadBlob(blob, `${cvFileBase(cv.name)}.pdf`);
}

function exportHtml(cv: Cv) {
  const blob = new Blob([buildCvHtml(cv)], { type: "text/html;charset=utf-8" });
  downloadBlob(blob, `${cvFileBase(cv.name)}.html`);
}

/**
 * PDF / HTML export for a CV. Render `measurer` (off-screen) so the PDF
 * can break pages where the on-screen A4 sheets do.
 */
export function useCvExport(cv: Cv) {
  const [busy, setBusy] = useState<"pdf" | "html" | null>(null);
  const { pageStarts, measurer } = useCvPages(cv);

  async function run(format: "pdf" | "html") {
    setBusy(format);
    try {
      if (format === "pdf") await exportPdf(cv, pageStarts);
      else exportHtml(cv);
      toast.success(`${format.toUpperCase()} downloaded`);
    } catch (error) {
      toast.error(
        `Export failed: ${error instanceof Error ? error.message : "unknown error"}`,
      );
    } finally {
      setBusy(null);
    }
  }

  return { busy, run, measurer };
}

/** Export button: a menu with PDF and HTML downloads. */
export function CvExportMenu({
  cv,
  className,
  compact = false,
}: {
  cv: Cv;
  className?: string;
  /** Icon-only below md (for the crowded edit bar). */
  compact?: boolean;
}) {
  const { busy, run, measurer } = useCvExport(cv);

  return (
    <>
      {measurer}
      <DropdownMenu modal={false}>
        <DropdownMenuTrigger asChild>
          <Button
            variant="outline"
            size="sm"
            disabled={busy !== null}
            aria-label={compact ? "Export CV" : undefined}
            title={compact ? "Export CV" : undefined}
            className={cn(
              "min-h-11 sm:min-h-8",
              compact && "min-w-11 sm:min-w-0",
              className,
            )}
          >
            {busy ? (
              <LoaderCircleIcon className="animate-spin" />
            ) : (
              <DownloadIcon />
            )}
            <span className={cn(compact && "hidden md:inline")}>
              {busy ? "Exporting…" : "Export"}
            </span>
            <ChevronDownIcon className={cn(compact && "hidden md:block")} />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-56">
          <DropdownMenuItem
            onSelect={() => void run("pdf")}
            className="flex-col items-start gap-0.5 py-2"
          >
            <span className="flex items-center gap-2 font-medium">
              <FileTextIcon className="size-4" />
              PDF
            </span>
            <span className="pl-6 text-xs text-muted-foreground">
              A4 document, ready to send
            </span>
          </DropdownMenuItem>
          <DropdownMenuItem
            onSelect={() => void run("html")}
            className="flex-col items-start gap-0.5 py-2"
          >
            <span className="flex items-center gap-2 font-medium">
              <CodeIcon className="size-4" />
              HTML
            </span>
            <span className="pl-6 text-xs text-muted-foreground">
              Single web page file
            </span>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </>
  );
}
