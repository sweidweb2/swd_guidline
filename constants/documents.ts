import { PRICING_FILE_TYPES } from "@/constants/pricing-files";

/** Private bucket and folder for the Media → Documents files (see the migration). */
export const DOCUMENTS_BUCKET = "documents";
export const DOCUMENTS_FOLDER = "files";

/** Limits — kept in sync with the documents_resources table / bucket. */
export const DOCUMENT_LIMITS = {
  /** 25 MB per file (bucket file_size_limit + table check). */
  maxBytes: 25 * 1024 * 1024,
  /** Most documents the page holds (row-limit trigger). */
  maxDocuments: 500,
  nameMax: 150,
  /** Files added at once. */
  maxBatch: 10,
} as const;

/** Allowed extensions → the content type sent to Storage (bucket allow-list). */
export const DOCUMENT_TYPES = {
  pdf: PRICING_FILE_TYPES.pdf,
  doc: PRICING_FILE_TYPES.doc,
  docx: PRICING_FILE_TYPES.docx,
  xls: PRICING_FILE_TYPES.xls,
  xlsx: PRICING_FILE_TYPES.xlsx,
  ppt: PRICING_FILE_TYPES.ppt,
  pptx: PRICING_FILE_TYPES.pptx,
  csv: PRICING_FILE_TYPES.csv,
  txt: PRICING_FILE_TYPES.txt,
  md: PRICING_FILE_TYPES.md,
} as const;

export type DocumentExt = keyof typeof DOCUMENT_TYPES;

export function isDocumentExt(ext: string): ext is DocumentExt {
  return Object.hasOwn(DOCUMENT_TYPES, ext);
}

/** For the file input's `accept`. */
export const DOCUMENT_ACCEPT = Object.keys(DOCUMENT_TYPES)
  .map((ext) => `.${ext}`)
  .join(",");

/** "PDF, DOC, DOCX, …" for hints. */
export const DOCUMENT_TYPES_LABEL = Object.keys(DOCUMENT_TYPES)
  .map((ext) => ext.toUpperCase())
  .join(", ");

/** `files/<uuid>.<ext>` — the only paths the table accepts. */
export const DOCUMENT_PATH_RE =
  /^files\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(pdf|docx?|xlsx?|pptx?|csv|txt|md)$/;

/** Signed open / download links live this long. */
export const DOCUMENT_URL_TTL_SECONDS = 60;
