import {
  FileArchiveIcon,
  FileIcon,
  FileImageIcon,
  FileSpreadsheetIcon,
  FileTextIcon,
  PresentationIcon,
} from "lucide-react";

import { fileExtension } from "@/constants/pricing-files";
import { cn } from "@/lib/utils";

const KINDS = {
  pdf: {
    Icon: FileTextIcon,
    tone: "bg-red-500/12 text-red-600 dark:text-red-400",
  },
  doc: {
    Icon: FileTextIcon,
    tone: "bg-blue-500/12 text-blue-600 dark:text-blue-400",
  },
  sheet: {
    Icon: FileSpreadsheetIcon,
    tone: "bg-emerald-500/12 text-emerald-700 dark:text-emerald-400",
  },
  slides: {
    Icon: PresentationIcon,
    tone: "bg-orange-500/12 text-orange-600 dark:text-orange-400",
  },
  image: {
    Icon: FileImageIcon,
    tone: "bg-violet-500/12 text-violet-600 dark:text-violet-400",
  },
  archive: {
    Icon: FileArchiveIcon,
    tone: "bg-amber-500/15 text-amber-700 dark:text-amber-400",
  },
  text: { Icon: FileTextIcon, tone: "bg-muted text-muted-foreground" },
  other: { Icon: FileIcon, tone: "bg-muted text-muted-foreground" },
} as const;

function kindOf(ext: string): keyof typeof KINDS {
  switch (ext) {
    case "pdf":
      return "pdf";
    case "doc":
    case "docx":
      return "doc";
    case "xls":
    case "xlsx":
    case "csv":
      return "sheet";
    case "ppt":
    case "pptx":
      return "slides";
    case "png":
    case "jpg":
    case "jpeg":
    case "webp":
      return "image";
    case "zip":
      return "archive";
    case "txt":
    case "md":
      return "text";
    default:
      return "other";
  }
}

/** Colored tile with an icon for the file's type, plus its extension. */
export function FileIconTile({
  name,
  className,
}: {
  name: string;
  className?: string;
}) {
  const ext = fileExtension(name);
  const { Icon, tone } = KINDS[kindOf(ext)];
  return (
    <span
      aria-hidden
      className={cn(
        "relative flex size-11 shrink-0 flex-col items-center justify-center rounded-lg",
        tone,
        className,
      )}
    >
      <Icon className="size-5" />
      {ext ? (
        <span className="mt-0.5 text-[0.55rem] leading-none font-bold tracking-wide uppercase">
          {ext.slice(0, 4)}
        </span>
      ) : null}
    </span>
  );
}
