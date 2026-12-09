import { PROJECT_IMAGES_BUCKET } from "@/constants/projects";
import { createClient } from "@/lib/supabase/server";
import type { Project } from "@/types/project";

/** Portfolio projects in display order, with public image URLs. */
export async function getProjects(): Promise<Project[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("projects")
    .select(
      "id, sort_order, name, description, image_path, github_url, website_url",
    )
    .order("sort_order", { ascending: true });

  if (error) throw error;

  const bucket = supabase.storage.from(PROJECT_IMAGES_BUCKET);
  return (data ?? []).map((row) => ({
    id: row.id,
    order: row.sort_order,
    name: row.name,
    description: row.description,
    imagePath: row.image_path,
    imageUrl: row.image_path
      ? bucket.getPublicUrl(row.image_path).data.publicUrl
      : null,
    githubUrl: row.github_url,
    websiteUrl: row.website_url,
  }));
}
