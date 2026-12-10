import type { InspirationImage } from "@/types/inspiration-image";

/** File name for a downloaded image, e.g. `hero-1a2b3c4d.webp`. */
export function inspirationImageFileName(
  image: Pick<InspirationImage, "id" | "category" | "imagePath">,
) {
  const ext = image.imagePath.split(".").pop() ?? "webp";
  const slug =
    image.category
      .normalize("NFKD")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "image";
  return `${slug}-${image.id.slice(0, 8)}.${ext}`;
}

/**
 * Public URL that Supabase Storage serves as an attachment
 * (`?download=<name>` sets Content-Disposition), so the browser saves the
 * file instead of opening it — `<a download>` is ignored cross-origin.
 */
export function inspirationImageDownloadUrl(
  image: Pick<InspirationImage, "id" | "category" | "imagePath" | "imageUrl">,
) {
  const url = new URL(image.imageUrl);
  url.searchParams.set("download", inspirationImageFileName(image));
  return url.toString();
}
