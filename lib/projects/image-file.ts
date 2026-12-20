import {
  PROJECT_IMAGE_TYPES,
  PROJECT_LIMITS,
  type ProjectImageMime,
} from "@/constants/projects";

export type ImageFileCheck =
  | { ok: true; mime: ProjectImageMime; ext: string }
  | { ok: false; message: string };

/** The first bytes of a file: enough for `sniffImageType`. */
export async function readFileHead(file: Blob): Promise<Uint8Array> {
  return new Uint8Array(await file.slice(0, 16).arrayBuffer());
}

/** Detects the real image type from the first bytes of the file. */
export function sniffImageType(bytes: Uint8Array): ProjectImageMime | null {
  const at = (i: number, ...values: number[]) =>
    values.every((v, k) => bytes[i + k] === v);
  const ascii = (i: number, text: string) =>
    [...text].every((c, k) => bytes[i + k] === c.charCodeAt(0));

  if (at(0, 0xff, 0xd8, 0xff)) return "image/jpeg";
  if (at(0, 0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a)) return "image/png";
  if (ascii(0, "RIFF") && ascii(8, "WEBP")) return "image/webp";
  if (ascii(4, "ftyp") && (ascii(8, "avif") || ascii(8, "avis")))
    return "image/avif";
  return null;
}

/**
 * Checks a picked file before upload: size, declared type, and that the
 * bytes really are that image type (a renamed file is rejected).
 */
export function checkImageFile(
  file: { size: number; type: string },
  head: Uint8Array,
): ImageFileCheck {
  if (file.size === 0) return { ok: false, message: "That file is empty" };
  if (file.size > PROJECT_LIMITS.imageMaxBytes) {
    return { ok: false, message: "Image must be 5 MB or smaller" };
  }
  if (!(file.type in PROJECT_IMAGE_TYPES)) {
    return { ok: false, message: "Use a JPG, PNG, WebP or AVIF image" };
  }
  const real = sniffImageType(head);
  if (real !== file.type) {
    return { ok: false, message: "That file isn't a valid image" };
  }
  return { ok: true, mime: real, ext: PROJECT_IMAGE_TYPES[real] };
}
