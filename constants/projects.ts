/** Supabase Storage bucket for project images (public read). */
export const PROJECT_IMAGES_BUCKET = "project-images";

/** Folder inside the bucket; storage policies only allow uploads here. */
export const PROJECT_IMAGES_FOLDER = "projects";

/** Limits — kept in sync with the projects table checks and bucket config. */
export const PROJECT_LIMITS = {
  nameMin: 2,
  nameMax: 80,
  descriptionMax: 600,
  githubUrlMax: 300,
  websiteUrlMax: 2048,
  /** Most projects the portfolio holds (checked when creating). */
  maxProjects: 60,
  imageMaxBytes: 5 * 1024 * 1024,
} as const;

/** Accepted image types → file extension used in the storage path. */
export const PROJECT_IMAGE_TYPES = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/avif": "avif",
} as const;

export type ProjectImageMime = keyof typeof PROJECT_IMAGE_TYPES;

/** `projects/<uuid>.<ext>` — the only image paths the table accepts. */
export const PROJECT_IMAGE_PATH_RE =
  /^projects\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(jpg|png|webp|avif)$/;
