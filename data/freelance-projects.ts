import "server-only";

import { cache } from "react";

import { createClient } from "@/lib/supabase/server";
import type { Database } from "@/types/database";
import type {
  FreelanceProject,
  FreelanceProjectOption,
} from "@/types/freelance-project";

const COLUMNS =
  "id, client_name, client_number, niche, name, description, type, status, start_date, deadline, completed_at, repo_url, live_url, notes, created_at, updated_at";

type ProjectRow = Omit<
  Database["public"]["Tables"]["freelance_projects"]["Row"],
  "created_by"
>;

function toProject(row: ProjectRow): FreelanceProject {
  return {
    id: row.id,
    clientName: row.client_name,
    clientNumber: row.client_number,
    niche: row.niche,
    name: row.name,
    description: row.description,
    type: row.type,
    status: row.status,
    startDate: row.start_date,
    deadline: row.deadline,
    completedAt: row.completed_at,
    repoUrl: row.repo_url,
    liveUrl: row.live_url,
    notes: row.notes,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

/**
 * Every freelance project, newest start first (at most a few hundred rows,
 * capped by the row-limit trigger). RLS limits reads to admins.
 */
export async function getFreelanceProjects(): Promise<FreelanceProject[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("freelance_projects")
    .select(COLUMNS)
    .order("start_date", { ascending: false })
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data ?? []).map(toProject);
}

/**
 * One freelance project, or null if it doesn't exist. Request-cached, so the
 * details page and its metadata share one read.
 */
export const getFreelanceProject = cache(async function getFreelanceProject(
  id: string,
): Promise<FreelanceProject | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("freelance_projects")
    .select(COLUMNS)
    .eq("id", id)
    .maybeSingle();
  if (error) throw error;
  return data ? toProject(data) : null;
});

/**
 * Projects to pick from (the pricing form): newest start first, then by
 * name. Only what the select shows.
 */
export async function getFreelanceProjectOptions(): Promise<
  FreelanceProjectOption[]
> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("freelance_projects")
    .select("id, name, client_name")
    .order("start_date", { ascending: false })
    .order("name", { ascending: true });
  if (error) throw error;
  return (data ?? []).map((row) => ({
    id: row.id,
    name: row.name,
    clientName: row.client_name,
  }));
}
