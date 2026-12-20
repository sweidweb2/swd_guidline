"use server";

import { revalidatePath } from "next/cache";
import { after } from "next/server";

import { publicPath } from "@/constants/routes";
import {
  PROJECT_IMAGE_TYPES,
  PROJECT_IMAGES_BUCKET,
  PROJECT_IMAGES_FOLDER,
  PROJECT_LIMITS,
} from "@/constants/projects";
import {
  internalError,
  requireAdminUser,
  STALE_MESSAGE,
  validationError,
} from "@/actions/_shared";
import {
  objectExists,
  removeObjects,
  type Supabase,
} from "@/lib/storage/objects";
import { createClient } from "@/lib/supabase/server";
import {
  projectIdSchema,
  projectSchema,
  type ProjectInput,
} from "@/validations/project";

export type ProjectActionResult =
  | { status: "success" }
  | { status: "error"; message: string }
  | { status: "validation_error"; message: string };

/** The image must already be uploaded to the bucket by this session. */
async function imageExists(supabase: Supabase, path: string | null) {
  return !path || objectExists(supabase, PROJECT_IMAGES_BUCKET, path);
}

async function removeImage(supabase: Supabase, path: string | null) {
  if (!path) return;
  await removeObjects(
    supabase,
    PROJECT_IMAGES_BUCKET,
    [path],
    "actions.projects.image.remove",
  );
}

/** Uploads younger than this are never swept: their save may be in flight. */
const ORPHAN_MIN_AGE_MS = 10 * 60 * 1000;

/**
 * Deletes bucket images no project uses. Checking "is it used?" and deleting
 * in the same request can race with a save, so only uploads older than
 * ORPHAN_MIN_AGE_MS are removed — by then any save that wanted them has
 * finished. Best effort: failures are logged, never shown.
 */
async function sweepOrphanImages(supabase: Supabase) {
  try {
    const [{ data: files }, { data: rows }] = await Promise.all([
      supabase.storage.from(PROJECT_IMAGES_BUCKET).list(PROJECT_IMAGES_FOLDER, {
        limit: 1000,
      }),
      supabase.from("projects").select("image_path"),
    ]);
    if (!files || !rows) return;
    const used = new Set(rows.map((r) => r.image_path));
    const cutoff = Date.now() - ORPHAN_MIN_AGE_MS;
    const orphans = files
      .filter(
        (f) =>
          f.id &&
          !used.has(`${PROJECT_IMAGES_FOLDER}/${f.name}`) &&
          // No timestamp: keep the file rather than risk a used one.
          f.created_at !== null &&
          new Date(f.created_at).getTime() < cutoff,
      )
      .map((f) => `${PROJECT_IMAGES_FOLDER}/${f.name}`);
    if (orphans.length > 0) {
      await supabase.storage.from(PROJECT_IMAGES_BUCKET).remove(orphans);
    }
  } catch (error) {
    console.error("[actions.projects.sweep]", error);
  }
}

/**
 * Runs the sweep after the response is sent (it lists the bucket and every
 * project), so saving a project doesn't wait for housekeeping.
 */
function scheduleOrphanSweep(supabase: Supabase) {
  after(() => sweepOrphanImages(supabase));
}

/** Postgres program_limit_exceeded, raised by the enforce_row_limit trigger. */
const ROW_LIMIT_CODE = "54000";

function revalidatePortfolio() {
  revalidatePath(publicPath("portfolio"));
}

export async function createProject(
  input: ProjectInput,
): Promise<ProjectActionResult> {
  const auth = await requireAdminUser();
  if (!auth.ok) return auth.result;

  const parsed = projectSchema.safeParse(input);
  if (!parsed.success) {
    return validationError(parsed.error, "Invalid project data");
  }
  const { name, description, githubUrl, websiteUrl, imagePath, order } =
    parsed.data;

  const supabase = await createClient();
  if (!(await imageExists(supabase, imagePath))) {
    return { status: "error", message: "The image upload was not found" };
  }

  // One transaction: insert, then move to the requested position.
  const { error } = await supabase.rpc("create_project", {
    p_name: name,
    p_description: description,
    p_image_path: imagePath,
    p_github_url: githubUrl,
    p_website_url: websiteUrl,
    p_position: order,
  });
  if (error) {
    // Over the cap: the projects_enforce_limit trigger (54000) rejected the
    // insert before it happened, so the upload is certainly unused.
    if (error.code === ROW_LIMIT_CODE) {
      await removeImage(supabase, imagePath);
      return {
        status: "error",
        message: `The portfolio is limited to ${PROJECT_LIMITS.maxProjects} projects`,
      };
    }
    // Otherwise the upload is left for the sweep: the insert may have
    // committed even though the response failed, and deleting a used image
    // breaks the page.
    return internalError("actions.projects", error);
  }

  revalidatePortfolio();
  scheduleOrphanSweep(supabase);
  return { status: "success" };
}

export async function updateProject(
  id: string,
  input: ProjectInput,
): Promise<ProjectActionResult> {
  const auth = await requireAdminUser();
  if (!auth.ok) return auth.result;

  const parsedId = projectIdSchema.safeParse(id);
  const parsed = projectSchema.safeParse(input);
  if (!parsedId.success) return { status: "error", message: "Invalid project" };
  if (!parsed.success) {
    return validationError(parsed.error, "Invalid project data");
  }
  const { name, description, githubUrl, websiteUrl, imagePath, order } =
    parsed.data;

  const supabase = await createClient();
  const { data: current, error: readError } = await supabase
    .from("projects")
    .select("image_path")
    .eq("id", parsedId.data)
    .maybeSingle();
  if (readError) return internalError("actions.projects", readError);
  if (!current) return { status: "error", message: "Project not found" };

  const imageChanged = current.image_path !== imagePath;
  if (imageChanged && !(await imageExists(supabase, imagePath))) {
    return { status: "error", message: "The image upload was not found" };
  }

  // One transaction: update the row, then move to the requested position.
  // Applies only if the project still has the image read above, so a
  // concurrent save that swapped it first doesn't get its file deleted below.
  const { data: found, error } = await supabase.rpc("update_project", {
    p_id: parsedId.data,
    p_name: name,
    p_description: description,
    p_image_path: imagePath,
    p_github_url: githubUrl,
    p_website_url: websiteUrl,
    p_position: order,
    p_expected_image_path: current.image_path,
  });
  if (error || !found) {
    // A new upload is left for the sweep (see createProject).
    if (error) return internalError("actions.projects", error);
    const { count } = await supabase
      .from("projects")
      .select("id", { count: "exact", head: true })
      .eq("id", parsedId.data);
    return {
      status: "error",
      message: (count ?? 0) > 0 ? STALE_MESSAGE : "Project not found",
    };
  }

  // The old image is no longer used by any project.
  if (imageChanged) await removeImage(supabase, current.image_path);
  revalidatePortfolio();
  return { status: "success" };
}

export async function deleteProject(id: string): Promise<ProjectActionResult> {
  const auth = await requireAdminUser();
  if (!auth.ok) return auth.result;

  const parsedId = projectIdSchema.safeParse(id);
  if (!parsedId.success) return { status: "error", message: "Invalid project" };

  // RPC: takes the ordering lock before deleting (no lock-order deadlock).
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("delete_project", {
    p_id: parsedId.data,
  });
  if (error) return internalError("actions.projects", error);
  const deleted = data?.[0];
  if (!deleted) return { status: "error", message: "Project not found" };

  await removeImage(supabase, deleted.deleted_image_path);
  revalidatePortfolio();
  return { status: "success" };
}

/**
 * Called when a save failed after the image was uploaded. It does not delete
 * the file itself: the save may actually have committed (e.g. a timeout), and
 * deleting then would break a saved project. Unused uploads are removed by
 * the age-guarded sweep instead.
 */
export async function discardProjectImage(
  path: string,
): Promise<ProjectActionResult> {
  const auth = await requireAdminUser();
  if (!auth.ok) return auth.result;

  const parsed = projectSchema.shape.imagePath.safeParse(path);
  if (!parsed.success || !parsed.data) {
    return { status: "error", message: "Invalid image" };
  }

  scheduleOrphanSweep(await createClient());
  return { status: "success" };
}

const IMAGE_EXTENSIONS = new Set<string>(Object.values(PROJECT_IMAGE_TYPES));

/**
 * One-time signed upload for a new project image. Auth cookies are httpOnly,
 * so the browser can't upload as the user; the server creates the signed URL
 * as the signed-in user (storage RLS: admins only) and the browser uploads
 * the file directly to Storage with the token.
 */
export async function createProjectImageUpload(
  ext: string,
): Promise<
  | { status: "success"; path: string; token: string }
  | { status: "error"; message: string }
> {
  const auth = await requireAdminUser();
  if (!auth.ok) return auth.result;
  if (!IMAGE_EXTENSIONS.has(ext)) {
    return { status: "error", message: "Unsupported image type" };
  }

  const path = `${PROJECT_IMAGES_FOLDER}/${crypto.randomUUID()}.${ext}`;
  const supabase = await createClient();
  const { data, error } = await supabase.storage
    .from(PROJECT_IMAGES_BUCKET)
    .createSignedUploadUrl(path);

  if (error || !data) {
    return { status: "error", message: "Image upload is not allowed" };
  }
  return { status: "success", path: data.path, token: data.token };
}
