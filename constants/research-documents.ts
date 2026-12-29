import { DOCUMENT_TYPES, DOCUMENT_TYPES_LABEL } from "@/constants/documents";
import { fileExtension } from "@/constants/pricing-files";

/** Private bucket and folder for documents of researches (see the migration). */
export const RESEARCH_DOCUMENTS_BUCKET = "research-documents";
export const RESEARCH_DOCUMENTS_FOLDER = "researches";

/** Limits — kept in sync with the research_documents table / bucket. */
export const RESEARCH_DOCUMENT_LIMITS = {
  /** 25 MB per file (bucket file_size_limit + table check). */
  maxBytes: 25 * 1024 * 1024,
  /** Documents per research (row-limit trigger). */
  maxFiles: 30,
  /** Files picked / dropped at once. */
  maxBatch: 10,
} as const;

/** Same file types as Media → Documents. */
export const RESEARCH_DOCUMENT_TYPES = DOCUMENT_TYPES;
export const RESEARCH_DOCUMENT_TYPES_LABEL = DOCUMENT_TYPES_LABEL;

/** Types a browser can show inside the page; the rest open or download. */
const VIEWABLE = ["pdf", "txt"];

export function isViewableDocument(name: string): boolean {
  return VIEWABLE.includes(fileExtension(name));
}

/** Signed open / download links live this long. */
export const RESEARCH_DOCUMENT_URL_TTL_SECONDS = 60;
/** Longer for the in-page viewer: PDF viewers fetch large files in parts. */
export const RESEARCH_DOCUMENT_VIEW_TTL_SECONDS = 10 * 60;
