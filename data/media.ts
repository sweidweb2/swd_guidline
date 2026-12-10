import {
  IMAGE_ORIENTATIONS,
  INSPIRATION_IMAGES_BUCKET,
  type ImageOrientation,
} from "@/constants/inspiration-images";
import { createPublicClient } from "@/lib/supabase/public";
import type { Illustration } from "@/types/illustration";

export type MediaOverview = {
  illustrations: { count: number; preview: Illustration[] };
  images: {
    count: number;
    preview: { id: string; imageUrl: string; orientation: ImageOrientation }[];
  };
};

const EMPTY: MediaOverview = {
  illustrations: { count: 0, preview: [] },
  images: { count: 0, preview: [] },
};

/**
 * Counts + a few newest items per media group for the /media hub. Uses the
 * cookie-less client so the hub can be statically rendered; writes call
 * revalidatePath("/media").
 */
export async function getMediaOverview(): Promise<MediaOverview> {
  const supabase = createPublicClient();
  const [illustrations, images] = await Promise.all([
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
  ]);

  const error = illustrations.error ?? images.error;
  if (error) {
    // CI builds use placeholder Supabase credentials; prerender an empty hub
    // there instead of failing. At runtime errors still surface.
    if (process.env.NEXT_PHASE === "phase-production-build") return EMPTY;
    throw error;
  }

  const bucket = supabase.storage.from(INSPIRATION_IMAGES_BUCKET);
  return {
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
