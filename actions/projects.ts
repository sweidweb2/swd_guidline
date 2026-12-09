"use server";

import { revalidatePath } from "next/cache";
import { match, P } from "ts-pattern";

import { publicPath } from "@/constants/routes";
import {
  PROJECT_IMAGE_TYPES,
  PROJECT_IMAGES_BUCKET,
  PROJECT_IMAGES_FOLDER,
  PROJECT_LIMITS,
} from "@/constants/projects";
import { getVerifiedAdminUser } from "@/data/auth";
import { dbErrorMessage } from "@/lib/actions";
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

type Supabase = Awaited<ReturnType<typeof createClient>>;

function firstIssue(error: { issues: { message: string }[] }) {
  return error.issues[0]?.message ?? "Invalid project data";
}

/** The image must already be uploaded to the bucket by this session. */
async function imageExists(supabase: Supabase, path: string | null) {
  if (!path) return true;
  const { data } = await supabase.storage
    .from(PROJECT_IMAGES_BUCKET)
    .exists(path);
  return data === true;
}

async function removeImage(supabase: Supabase, path: string | null) {
  if (!path) return;
  await supabase.storage.from(PROJECT_IMAGES_BUCKET).remove([path]);
}

/** Moves a project to `position`; others shift. Returns an error message. */
async function moveProject(supabase: Supabase, id: string, position: number) {
  const { error } = await supabase.rpc("move_project", {
    p_id: id,
    p_position: position,
  });
  return error
    ? (console.error("[actions.projects.move]", error),
      "Saved, but the display order could not be updated")
    : null;
}

function revalidatePortfolio() {
  revalidatePath(publicPath("portfolio"));
}

export async function createProject(
  input: ProjectInput,
): Promise<ProjectActionResult> {
  const user = await getVerifiedAdminUser();
  if (!user)
    return { status: "error", message: "You are not allowed to do that" };

  const parsed = projectSchema.safeParse(input);
  if (!parsed.success) {
    return { status: "validation_error", message: firstIssue(parsed.error) };
  }
  const { name, description, githubUrl, websiteUrl, imagePath, order } =
    parsed.data;

  const supabase = await createClient();
  const { count } = await supabase
    .from("projects")
    .select("id", { count: "exact", head: true });
  if ((count ?? 0) >= PROJECT_LIMITS.maxProjects) {
    await removeImage(supabase, imagePath);
    return {
      status: "error",
      message: `The portfolio is limited to ${PROJECT_LIMITS.maxProjects} projects`,
    };
  }

  if (!(await imageExists(supabase, imagePath))) {
    return { status: "error", message: "The image upload was not found" };
  }

  // New projects are appended; then moved if another position was asked.
  const { data: created, error } = await supabase
    .from("projects")
    .insert({
      name,
      description,
      image_path: imagePath,
      github_url: githubUrl,
      website_url: websiteUrl,
      created_by: user.id,
    })
    .select("id, sort_order")
    .single();

  return match({ error, created })
    .with({ error: P.not(P.nullish) }, async ({ error: err }) => {
      await removeImage(supabase, imagePath);
      return {
        status: "error" as const,
        message: dbErrorMessage("actions.projects", err),
      };
    })
    .with({ created: P.not(P.nullish) }, async ({ created: row }) => {
      const moveError =
        order !== row.sort_order
          ? await moveProject(supabase, row.id, order)
          : null;
      revalidatePortfolio();
      return moveError
        ? { status: "error" as const, message: moveError }
        : { status: "success" as const };
    })
    .otherwise(() => ({
      status: "error" as const,
      message: "Project was not created",
    }));
}

export async function updateProject(
  id: string,
  input: ProjectInput,
): Promise<ProjectActionResult> {
  const user = await getVerifiedAdminUser();
  if (!user)
    return { status: "error", message: "You are not allowed to do that" };

  const parsedId = projectIdSchema.safeParse(id);
  const parsed = projectSchema.safeParse(input);
  if (!parsedId.success) return { status: "error", message: "Invalid project" };
  if (!parsed.success) {
    return { status: "validation_error", message: firstIssue(parsed.error) };
  }
  const { name, description, githubUrl, websiteUrl, imagePath, order } =
    parsed.data;

  const supabase = await createClient();
  const { data: current, error: readError } = await supabase
    .from("projects")
    .select("image_path, sort_order")
    .eq("id", parsedId.data)
    .maybeSingle();
  if (readError)
    return {
      status: "error",
      message: dbErrorMessage("actions.projects", readError),
    };
  if (!current) return { status: "error", message: "Project not found" };

  const imageChanged = current.image_path !== imagePath;
  if (imageChanged && !(await imageExists(supabase, imagePath))) {
    return { status: "error", message: "The image upload was not found" };
  }

  const { error } = await supabase
    .from("projects")
    .update({
      name,
      description,
      image_path: imagePath,
      github_url: githubUrl,
      website_url: websiteUrl,
    })
    .eq("id", parsedId.data);

  return match({ error })
    .with({ error: P.not(P.nullish) }, async ({ error: err }) => {
      if (imageChanged) await removeImage(supabase, imagePath);
      return {
        status: "error" as const,
        message: dbErrorMessage("actions.projects", err),
      };
    })
    .otherwise(async () => {
      // The old image is no longer used by any project.
      if (imageChanged) await removeImage(supabase, current.image_path);
      const moveError =
        order !== current.sort_order
          ? await moveProject(supabase, parsedId.data, order)
          : null;
      revalidatePortfolio();
      return moveError
        ? { status: "error" as const, message: moveError }
        : { status: "success" as const };
    });
}

export async function deleteProject(id: string): Promise<ProjectActionResult> {
  const user = await getVerifiedAdminUser();
  if (!user)
    return { status: "error", message: "You are not allowed to do that" };

  const parsedId = projectIdSchema.safeParse(id);
  if (!parsedId.success) return { status: "error", message: "Invalid project" };

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("projects")
    .delete()
    .eq("id", parsedId.data)
    .select("image_path")
    .maybeSingle();

  if (error)
    return {
      status: "error",
      message: dbErrorMessage("actions.projects", error),
    };
  if (!data) return { status: "error", message: "Project not found" };

  await removeImage(supabase, data.image_path);
  revalidatePortfolio();
  return { status: "success" };
}

/** Removes an image the form uploaded but never saved (e.g. on failure). */
export async function discardProjectImage(
  path: string,
): Promise<ProjectActionResult> {
  const user = await getVerifiedAdminUser();
  if (!user)
    return { status: "error", message: "You are not allowed to do that" };

  const parsed = projectSchema.shape.imagePath.safeParse(path);
  if (!parsed.success || !parsed.data) {
    return { status: "error", message: "Invalid image" };
  }

  const supabase = await createClient();
  const { count } = await supabase
    .from("projects")
    .select("id", { count: "exact", head: true })
    .eq("image_path", parsed.data);
  // Never delete an image a saved project still uses.
  if ((count ?? 0) > 0) return { status: "success" };

  await removeImage(supabase, parsed.data);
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
  const user = await getVerifiedAdminUser();
  if (!user)
    return { status: "error", message: "You are not allowed to do that" };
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
