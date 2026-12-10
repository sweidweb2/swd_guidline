import {
  IMAGE_ORIENTATIONS,
  INSPIRATION_IMAGES_BUCKET,
  type ImageOrientation,
} from "@/constants/inspiration-images";
import { createClient } from "@/lib/supabase/server";
import type { InspirationImage } from "@/types/inspiration-image";

const isOrientation = (value: string): value is ImageOrientation =>
  (IMAGE_ORIENTATIONS as readonly string[]).includes(value);

/** Inspirational images, newest first, with public image URLs. */
export async function getInspirationImages(): Promise<InspirationImage[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("inspiration_images")
    .select("id, category, orientation, image_path")
    .order("created_at", { ascending: false });

  if (error) throw error;

  const bucket = supabase.storage.from(INSPIRATION_IMAGES_BUCKET);
  return (data ?? []).map((row) => ({
    id: row.id,
    category: row.category,
    // The table only allows these three; fall back defensively anyway.
    orientation: isOrientation(row.orientation) ? row.orientation : "square",
    imagePath: row.image_path,
    imageUrl: bucket.getPublicUrl(row.image_path).data.publicUrl,
  }));
}

/** Unique, sorted categories from already-loaded images (no extra query). */
export function getInspirationImageCategories(
  images: Pick<InspirationImage, "category">[],
): string[] {
  const unique = new Set(images.map((image) => image.category.trim()));
  unique.delete("");
  return [...unique].sort((a, b) => a.localeCompare(b));
}
