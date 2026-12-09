import type { Tables } from "@/types/database";

export type ProjectRow = Tables<"projects">;

/** Shape used by the portfolio page. */
export type Project = {
  id: string;
  /** Display position, 1 = first. */
  order: number;
  name: string;
  description: string | null;
  imagePath: string | null;
  /** Public URL of the image in the project-images bucket. */
  imageUrl: string | null;
  githubUrl: string | null;
  websiteUrl: string | null;
};
