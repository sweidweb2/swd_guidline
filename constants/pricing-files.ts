/** Private bucket and folder for pricing files (see the migration). */
export const PRICING_FILES_BUCKET = "pricing-files";
export const PRICING_FILES_FOLDER = "pricings";

/** Limits — kept in sync with the pricing_project_files table / bucket. */
export const PRICING_FILE_LIMITS = {
  /** 25 MB per file (bucket file_size_limit + table check). */
  maxBytes: 25 * 1024 * 1024,
  /** Files per pricing (row-limit trigger). */
  maxFiles: 30,
  nameMin: 1,
  nameMax: 150,
  /** Files picked / dropped at once. */
  maxBatch: 10,
} as const;

/** Allowed extensions → the content type sent to Storage (bucket allow-list). */
export const PRICING_FILE_TYPES = {
  pdf: "application/pdf",
  doc: "application/msword",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  xls: "application/vnd.ms-excel",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  ppt: "application/vnd.ms-powerpoint",
  pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  csv: "text/csv",
  txt: "text/plain",
  md: "text/markdown",
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  webp: "image/webp",
  zip: "application/zip",
} as const;

export type PricingFileExt = keyof typeof PRICING_FILE_TYPES;

/** For the file input's `accept`. */
export const PRICING_FILE_ACCEPT = Object.keys(PRICING_FILE_TYPES)
  .map((ext) => `.${ext}`)
  .join(",");

/** "PDF, DOC, DOCX, …" for hints. */
export const PRICING_FILE_TYPES_LABEL = Object.keys(PRICING_FILE_TYPES)
  .filter((ext) => ext !== "jpeg")
  .map((ext) => ext.toUpperCase())
  .join(", ");

/** Lower-case extension of a file name, or "" when it has none. */
export function fileExtension(name: string): string {
  const dot = name.lastIndexOf(".");
  return dot > 0 ? name.slice(dot + 1).toLowerCase() : "";
}

export function isPricingFileExt(ext: string): ext is PricingFileExt {
  return Object.hasOwn(PRICING_FILE_TYPES, ext);
}

/** 1536 → "1.5 KB". */
export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const units = ["KB", "MB", "GB"];
  let value = bytes / 1024;
  let unit = 0;
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit += 1;
  }
  return `${value < 10 ? value.toFixed(1) : Math.round(value)} ${units[unit]}`;
}

/** Signed download links live this long. */
export const PRICING_FILE_URL_TTL_SECONDS = 60;
