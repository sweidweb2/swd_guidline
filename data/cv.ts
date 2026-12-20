import { cache } from "react";

import { sanitizeRichText } from "@/lib/rich-text/sanitize";
import { createClient } from "@/lib/supabase/server";
import type { Cv, CvSummary } from "@/types/cv";

/** Sections shown in a card's mini preview (only the top of page 1 shows). */
const PREVIEW_SECTIONS = 4;

/** CV cards: one user's CVs, or everyone's when no user is given. */
export async function getCvs(userId?: string): Promise<CvSummary[]> {
  const supabase = await createClient();
  let query = supabase
    .from("cvs")
    .select(
      "id, user_id, name, job_title, address, email, phone, linkedin_url, updated_at, cv_sections(count), preview:cv_sections(id, name, body, sort_order)",
    )
    .order("created_at", { ascending: true })
    .order("sort_order", { referencedTable: "preview", ascending: true })
    .limit(PREVIEW_SECTIONS, { referencedTable: "preview" });
  if (userId) query = query.eq("user_id", userId);

  const { data, error } = await query;
  if (error) throw error;

  return (data ?? []).map((row) => ({
    id: row.id,
    userId: row.user_id,
    name: row.name,
    jobTitle: row.job_title,
    sectionCount: row.cv_sections?.[0]?.count ?? 0,
    updatedAt: row.updated_at,
    preview: {
      id: row.id,
      userId: row.user_id,
      name: row.name,
      jobTitle: row.job_title,
      address: row.address,
      email: row.email,
      phone: row.phone,
      linkedinUrl: row.linkedin_url,
      sections: (row.preview ?? []).map((s) => ({
        id: s.id,
        name: s.name,
        body: s.body ? sanitizeRichText(s.body) : "",
        order: s.sort_order,
      })),
    },
  }));
}

/**
 * One CV with its sections in order (bodies sanitized again on read).
 * Request-cached: generateMetadata and the page share one query.
 */
export const getCv = cache(async (id: string): Promise<Cv | null> => {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("cvs")
    .select(
      "id, user_id, name, job_title, address, email, phone, linkedin_url, cv_sections(id, name, body, sort_order, updated_at)",
    )
    .eq("id", id)
    .order("sort_order", { referencedTable: "cv_sections", ascending: true })
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;

  return {
    id: data.id,
    userId: data.user_id,
    name: data.name,
    jobTitle: data.job_title,
    address: data.address,
    email: data.email,
    phone: data.phone,
    linkedinUrl: data.linkedin_url,
    sections: (data.cv_sections ?? []).map((s) => ({
      id: s.id,
      name: s.name,
      body: s.body ? sanitizeRichText(s.body) : "",
      order: s.sort_order,
      updatedAt: s.updated_at,
    })),
  };
});
