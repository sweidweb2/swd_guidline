"use server";

import { revalidatePath } from "next/cache";

import { CV_SECTION_LIMITS } from "@/constants/cv";
import { cvPath, publicPath } from "@/constants/routes";
import {
  dbErrorMessage,
  internalError,
  requireAdminUser,
  STALE_MESSAGE,
  validationError,
} from "@/actions/_shared";
import { isRichTextEmpty, sanitizeRichText } from "@/lib/rich-text/sanitize";
import { createClient } from "@/lib/supabase/server";
import {
  cvFormSchema,
  cvIdSchema,
  cvSectionFormSchema,
  cvSectionIdSchema,
  cvSectionPositionSchema,
  type CvFormInput,
  type CvSectionFormInput,
} from "@/validations/cv";
import { updatedAtSchema } from "@/validations/version";

export type CvActionResult =
  | { status: "success"; id: string }
  | { status: "error"; message: string }
  | { status: "validation_error"; message: string };

function revalidateCv(id?: string) {
  revalidatePath(publicPath("cv"));
  if (id) revalidatePath(cvPath(id));
}

function toColumns(values: ReturnType<typeof cvFormSchema.parse>) {
  return {
    name: values.name,
    job_title: values.jobTitle,
    address: values.address,
    email: values.email,
    phone: values.phone,
    linkedin_url: values.linkedinUrl,
  };
}

/** Sanitized body; "" when empty; null when over the limit. */
function cleanBody(html: string): string | null {
  if (isRichTextEmpty(html)) return "";
  const clean = sanitizeRichText(html);
  return clean.length > CV_SECTION_LIMITS.bodyMax ? null : clean;
}

// ─── CVs ────────────────────────────────────────────────────────────────

export async function createCv(input: CvFormInput): Promise<CvActionResult> {
  const auth = await requireAdminUser();
  if (!auth.ok) return auth.result;

  const parsed = cvFormSchema.safeParse(input);
  if (!parsed.success) return validationError(parsed.error);

  // The CV cap is enforced by the cvs_enforce_limit trigger (error 54000,
  // whose message internalError passes through).
  const supabase = await createClient();
  // user_id defaults to auth.uid() in the database.
  const { data, error } = await supabase
    .from("cvs")
    .insert(toColumns(parsed.data))
    .select("id")
    .single();
  if (error) return internalError("actions.cv", error);

  revalidateCv();
  return { status: "success", id: data.id };
}

export async function updateCv(
  id: string,
  input: CvFormInput,
): Promise<CvActionResult> {
  const auth = await requireAdminUser();
  if (!auth.ok) return auth.result;

  const parsedId = cvIdSchema.safeParse(id);
  if (!parsedId.success) return { status: "error", message: "Invalid CV" };
  const parsed = cvFormSchema.safeParse(input);
  if (!parsed.success) return validationError(parsed.error);

  // RLS only lets the owner update; no row back means not found / not yours.
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("cvs")
    .update(toColumns(parsed.data))
    .eq("id", parsedId.data)
    .select("id")
    .maybeSingle();
  if (error) return internalError("actions.cv", error);
  if (!data) return { status: "error", message: "CV not found" };

  revalidateCv(data.id);
  return { status: "success", id: data.id };
}

/** Deletes the CV; its sections go with it (on delete cascade). */
export async function deleteCv(id: string): Promise<CvActionResult> {
  const auth = await requireAdminUser();
  if (!auth.ok) return auth.result;

  const parsedId = cvIdSchema.safeParse(id);
  if (!parsedId.success) return { status: "error", message: "Invalid CV" };

  // RPC: takes the CV's ordering lock before deleting (no lock-order deadlock).
  const supabase = await createClient();
  const { data: deleted, error } = await supabase.rpc("delete_cv", {
    p_id: parsedId.data,
  });
  if (error) return internalError("actions.cv", error);
  if (!deleted) return { status: "error", message: "CV not found" };

  revalidateCv(parsedId.data);
  return { status: "success", id: parsedId.data };
}

// ─── Sections ───────────────────────────────────────────────────────────

export async function createCvSection(
  cvId: string,
  input: CvSectionFormInput,
): Promise<CvActionResult> {
  const auth = await requireAdminUser();
  if (!auth.ok) return auth.result;
  const { user } = auth;

  const parsedCvId = cvIdSchema.safeParse(cvId);
  if (!parsedCvId.success) return { status: "error", message: "Invalid CV" };
  const parsed = cvSectionFormSchema.safeParse(input);
  if (!parsed.success) return validationError(parsed.error);
  const body = cleanBody(parsed.data.body);
  if (body === null) {
    return { status: "validation_error", message: "Content is too long" };
  }

  const supabase = await createClient();
  const { data: cv, error: cvError } = await supabase
    .from("cvs")
    .select("id")
    .eq("id", parsedCvId.data)
    .eq("user_id", user.id)
    .maybeSingle();
  if (cvError) return internalError("actions.cv", cvError);
  if (!cv) return { status: "error", message: "CV not found" };

  // The section cap is enforced by the cv_sections_enforce_limit trigger.
  const { data, error } = await supabase
    .from("cv_sections")
    .insert({ cv_id: cv.id, name: parsed.data.name, body })
    .select("id")
    .single();
  if (error) return internalError("actions.cv", error);

  revalidateCv(cv.id);
  return { status: "success", id: data.id };
}

export async function updateCvSection(
  id: string,
  input: CvSectionFormInput,
  /** `updatedAt` of the section the form loaded (see updatedAtSchema). */
  updatedAt: string,
): Promise<CvActionResult> {
  const auth = await requireAdminUser();
  if (!auth.ok) return auth.result;

  const parsedId = cvSectionIdSchema.safeParse(id);
  if (!parsedId.success) return { status: "error", message: "Invalid section" };
  const parsed = cvSectionFormSchema.safeParse(input);
  if (!parsed.success) return validationError(parsed.error);
  const version = updatedAtSchema.safeParse(updatedAt);
  if (!version.success) return { status: "error", message: STALE_MESSAGE };
  const body = cleanBody(parsed.data.body);
  if (body === null) {
    return { status: "validation_error", message: "Content is too long" };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("cv_sections")
    .update({ name: parsed.data.name, body })
    .eq("id", parsedId.data)
    // Only if nobody saved since the form loaded it (no lost update).
    .eq("updated_at", version.data)
    .select("id, cv_id")
    .maybeSingle();
  if (error) return internalError("actions.cv", error);
  if (!data) {
    const { count } = await supabase
      .from("cv_sections")
      .select("id", { count: "exact", head: true })
      .eq("id", parsedId.data);
    return {
      status: "error",
      message: (count ?? 0) > 0 ? STALE_MESSAGE : "Section not found",
    };
  }

  revalidateCv(data.cv_id);
  return { status: "success", id: data.id };
}

export async function deleteCvSection(id: string): Promise<CvActionResult> {
  const auth = await requireAdminUser();
  if (!auth.ok) return auth.result;

  const parsedId = cvSectionIdSchema.safeParse(id);
  if (!parsedId.success) return { status: "error", message: "Invalid section" };

  // RPC: takes the CV's ordering lock before deleting (no lock-order deadlock).
  const supabase = await createClient();
  const { data: cvId, error } = await supabase.rpc("delete_cv_section", {
    p_id: parsedId.data,
  });
  if (error) return internalError("actions.cv", error);
  if (!cvId) return { status: "error", message: "Section not found" };

  revalidateCv(cvId);
  return { status: "success", id: parsedId.data };
}

/** Moves a section to `position` in its CV; the others shift (owner only). */
export async function moveCvSection(
  id: string,
  position: number,
): Promise<CvActionResult> {
  const auth = await requireAdminUser();
  if (!auth.ok) return auth.result;

  const parsedId = cvSectionIdSchema.safeParse(id);
  if (!parsedId.success) return { status: "error", message: "Invalid section" };
  const parsedPosition = cvSectionPositionSchema.safeParse(position);
  if (!parsedPosition.success) return validationError(parsedPosition.error);

  const supabase = await createClient();
  const { data: section, error: readError } = await supabase
    .from("cv_sections")
    .select("id, cv_id")
    .eq("id", parsedId.data)
    .maybeSingle();
  if (readError) return internalError("actions.cv", readError);
  if (!section) return { status: "error", message: "Section not found" };

  const { error } = await supabase.rpc("move_cv_section", {
    p_id: section.id,
    p_position: parsedPosition.data,
  });
  if (error) {
    return {
      status: "error",
      message:
        error.code === "42501"
          ? "You can't reorder this CV"
          : dbErrorMessage("actions.cv", error),
    };
  }

  revalidateCv(section.cv_id);
  return { status: "success", id: section.id };
}
