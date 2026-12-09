"use server";

import { revalidatePath } from "next/cache";

import { CV_LIMITS, CV_SECTION_LIMITS } from "@/constants/cv";
import { cvPath, publicPath } from "@/constants/routes";
import { getAuthUser } from "@/data/auth";
import { dbErrorMessage } from "@/lib/actions";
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

export type CvActionResult =
  | { status: "success"; id: string }
  | { status: "error"; message: string }
  | { status: "validation_error"; message: string };

type Failure = Exclude<CvActionResult, { status: "success" }>;

const SIGNED_OUT: Failure = {
  status: "error",
  message: "You must be signed in",
};

function issue(error: { issues: { message: string }[] }): Failure {
  return {
    status: "validation_error",
    message: error.issues[0]?.message ?? "Invalid data",
  };
}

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
  const user = await getAuthUser();
  if (!user) return SIGNED_OUT;

  const parsed = cvFormSchema.safeParse(input);
  if (!parsed.success) return issue(parsed.error);

  const supabase = await createClient();
  const { count, error: countError } = await supabase
    .from("cvs")
    .select("id", { count: "exact", head: true })
    .eq("user_id", user.id);
  if (countError)
    return {
      status: "error",
      message: dbErrorMessage("actions.cv", countError),
    };
  if ((count ?? 0) >= CV_LIMITS.maxCvs) {
    return {
      status: "error",
      message: `You can have at most ${CV_LIMITS.maxCvs} CVs`,
    };
  }

  // user_id defaults to auth.uid() in the database.
  const { data, error } = await supabase
    .from("cvs")
    .insert(toColumns(parsed.data))
    .select("id")
    .single();
  if (error)
    return { status: "error", message: dbErrorMessage("actions.cv", error) };

  revalidateCv();
  return { status: "success", id: data.id };
}

export async function updateCv(
  id: string,
  input: CvFormInput,
): Promise<CvActionResult> {
  const user = await getAuthUser();
  if (!user) return SIGNED_OUT;

  const parsedId = cvIdSchema.safeParse(id);
  if (!parsedId.success) return { status: "error", message: "Invalid CV" };
  const parsed = cvFormSchema.safeParse(input);
  if (!parsed.success) return issue(parsed.error);

  // RLS only lets the owner update; no row back means not found / not yours.
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("cvs")
    .update(toColumns(parsed.data))
    .eq("id", parsedId.data)
    .select("id")
    .maybeSingle();
  if (error)
    return { status: "error", message: dbErrorMessage("actions.cv", error) };
  if (!data) return { status: "error", message: "CV not found" };

  revalidateCv(data.id);
  return { status: "success", id: data.id };
}

/** Deletes the CV; its sections go with it (on delete cascade). */
export async function deleteCv(id: string): Promise<CvActionResult> {
  const user = await getAuthUser();
  if (!user) return SIGNED_OUT;

  const parsedId = cvIdSchema.safeParse(id);
  if (!parsedId.success) return { status: "error", message: "Invalid CV" };

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("cvs")
    .delete()
    .eq("id", parsedId.data)
    .select("id")
    .maybeSingle();
  if (error)
    return { status: "error", message: dbErrorMessage("actions.cv", error) };
  if (!data) return { status: "error", message: "CV not found" };

  revalidateCv(data.id);
  return { status: "success", id: data.id };
}

// ─── Sections ───────────────────────────────────────────────────────────

export async function createCvSection(
  cvId: string,
  input: CvSectionFormInput,
): Promise<CvActionResult> {
  const user = await getAuthUser();
  if (!user) return SIGNED_OUT;

  const parsedCvId = cvIdSchema.safeParse(cvId);
  if (!parsedCvId.success) return { status: "error", message: "Invalid CV" };
  const parsed = cvSectionFormSchema.safeParse(input);
  if (!parsed.success) return issue(parsed.error);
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
  if (cvError)
    return { status: "error", message: dbErrorMessage("actions.cv", cvError) };
  if (!cv) return { status: "error", message: "CV not found" };

  const { count, error: countError } = await supabase
    .from("cv_sections")
    .select("id", { count: "exact", head: true })
    .eq("cv_id", cv.id);
  if (countError)
    return {
      status: "error",
      message: dbErrorMessage("actions.cv", countError),
    };
  if ((count ?? 0) >= CV_SECTION_LIMITS.maxSections) {
    return {
      status: "error",
      message: `A CV can have at most ${CV_SECTION_LIMITS.maxSections} sections`,
    };
  }

  const { data, error } = await supabase
    .from("cv_sections")
    .insert({ cv_id: cv.id, name: parsed.data.name, body })
    .select("id")
    .single();
  if (error)
    return { status: "error", message: dbErrorMessage("actions.cv", error) };

  revalidateCv(cv.id);
  return { status: "success", id: data.id };
}

export async function updateCvSection(
  id: string,
  input: CvSectionFormInput,
): Promise<CvActionResult> {
  const user = await getAuthUser();
  if (!user) return SIGNED_OUT;

  const parsedId = cvSectionIdSchema.safeParse(id);
  if (!parsedId.success) return { status: "error", message: "Invalid section" };
  const parsed = cvSectionFormSchema.safeParse(input);
  if (!parsed.success) return issue(parsed.error);
  const body = cleanBody(parsed.data.body);
  if (body === null) {
    return { status: "validation_error", message: "Content is too long" };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("cv_sections")
    .update({ name: parsed.data.name, body })
    .eq("id", parsedId.data)
    .select("id, cv_id")
    .maybeSingle();
  if (error)
    return { status: "error", message: dbErrorMessage("actions.cv", error) };
  if (!data) return { status: "error", message: "Section not found" };

  revalidateCv(data.cv_id);
  return { status: "success", id: data.id };
}

export async function deleteCvSection(id: string): Promise<CvActionResult> {
  const user = await getAuthUser();
  if (!user) return SIGNED_OUT;

  const parsedId = cvSectionIdSchema.safeParse(id);
  if (!parsedId.success) return { status: "error", message: "Invalid section" };

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("cv_sections")
    .delete()
    .eq("id", parsedId.data)
    .select("id, cv_id")
    .maybeSingle();
  if (error)
    return { status: "error", message: dbErrorMessage("actions.cv", error) };
  if (!data) return { status: "error", message: "Section not found" };

  revalidateCv(data.cv_id);
  return { status: "success", id: data.id };
}

/** Moves a section to `position` in its CV; the others shift (owner only). */
export async function moveCvSection(
  id: string,
  position: number,
): Promise<CvActionResult> {
  const user = await getAuthUser();
  if (!user) return SIGNED_OUT;

  const parsedId = cvSectionIdSchema.safeParse(id);
  if (!parsedId.success) return { status: "error", message: "Invalid section" };
  const parsedPosition = cvSectionPositionSchema.safeParse(position);
  if (!parsedPosition.success) return issue(parsedPosition.error);

  const supabase = await createClient();
  const { data: section, error: readError } = await supabase
    .from("cv_sections")
    .select("id, cv_id")
    .eq("id", parsedId.data)
    .maybeSingle();
  if (readError)
    return {
      status: "error",
      message: dbErrorMessage("actions.cv", readError),
    };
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
