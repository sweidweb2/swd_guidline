import { DOCUMENT_LIMITS } from "@/constants/documents";
import { fileExtension } from "@/constants/pricing-files";

/**
 * `name` ending in the stored file's extension, so a renamed document still
 * downloads as something the computer can open ("Contract" → "Contract.pdf").
 * Shortens the name when the extension would push it over the limit.
 */
export function withStoredExtension(name: string, path: string): string {
  const ext = fileExtension(path);
  if (!ext || fileExtension(name) === ext) return name;
  const suffix = `.${ext}`;
  return `${name.slice(0, DOCUMENT_LIMITS.nameMax - suffix.length).trimEnd()}${suffix}`;
}
