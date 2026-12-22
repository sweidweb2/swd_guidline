import {
  IMAGE_ORIENTATIONS,
  INSPIRATION_IMAGES_BUCKET,
  type ImageOrientation,
} from "@/constants/inspiration-images";
import { createClient } from "@/lib/supabase/server";
import type { Illustration } from "@/types/illustration";

export type MediaOverview = {
  documents: { count: number; preview: { id: string; name: string }[] };
  illustrations: { count: number; preview: Illustration[] };
  images: {
    count: number;
    preview: { id: string; imageUrl: string; orientation: ImageOrientation }[];
  };
};

/**
 * Counts + a few newest items per media group for the /media hub (read as
 * the signed-in admin; the tables are admin-only).
 */
export async function getMediaOverview(): Promise<MediaOverview> {
  const supabase = await createClient();
  const [illustrations, images, documents] = await Promise.all([
    supabase
      .from("illustrations")
      .select("id, name, svg", { count: "exact" })
      .order("created_at", { ascending: false })
      .limit(3),
    supabase
      .from("inspiration_images")
      .select("id, image_path, orientation", { count: "exact" })
      .order("created_at", { ascending: false })
      .limit(3),
    supabase
      .from("documents_resources")
      .select("id, name", { count: "exact" })
      .order("created_at", { ascending: false })
      .limit(3),
  ]);

  const error = illustrations.error ?? images.error ?? documents.error;
  if (error) throw error;

  const bucket = supabase.storage.from(INSPIRATION_IMAGES_BUCKET);
  return {
    documents: {
      count: documents.count ?? 0,
      preview: documents.data ?? [],
    },
    illustrations: {
      count: illustrations.count ?? 0,
      preview: illustrations.data ?? [],
    },
    images: {
      count: images.count ?? 0,
      preview: (images.data ?? []).map((row) => ({
        id: row.id,
        imageUrl: bucket.getPublicUrl(row.image_path).data.publicUrl,
        orientation: (IMAGE_ORIENTATIONS as readonly string[]).includes(
          row.orientation,
        )
          ? (row.orientation as ImageOrientation)
          : "square",
      })),
    },
  };
}
