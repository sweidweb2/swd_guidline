import "server-only";

import { STARTUP_INVESTORS_PAGE_SIZE } from "@/constants/crm";
import { orIlike, orLikeValue } from "@/lib/db/like";
import { createClient } from "@/lib/supabase/server";
import type {
  StartupInvestor,
  StartupInvestorPage,
} from "@/types/startup-investor";
import type { StartupInvestorFilters } from "@/validations/startup-investor";

type Row = {
  id: string;
  name: string;
  website: string | null;
  referral_link: string | null;
  referral_platform: string | null;
  goal: string | null;
  note: string | null;
  created_at: string;
  updated_at: string;
};

const COLUMNS =
  "id, name, website, referral_link, referral_platform, goal, note, created_at, updated_at";

function toInvestor(row: Row): StartupInvestor {
  return {
    id: row.id,
    name: row.name,
    website: row.website,
    referralLink: row.referral_link,
    referralPlatform: row.referral_platform,
    goal: row.goal,
    note: row.note,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

/** Search term → a quoted `or()` ilike value (see orLikeValue). */
export const searchFilterValue = orLikeValue;

/** Columns the search box matches. */
const SEARCH_COLUMNS = [
  "name",
  "website",
  "referral_platform",
  "goal",
  "note",
] as const;

/**
 * One page of startup investors, newest first, filtered by a search term
 * (name, website, platform, goal, note) and an exact referral platform.
 * Admin-only by RLS; the portal layout already requires an admin.
 */
export async function listStartupInvestors(
  filters: StartupInvestorFilters,
): Promise<StartupInvestorPage> {
  const supabase = await createClient();
  const pageSize = STARTUP_INVESTORS_PAGE_SIZE;

  const query = () => {
    let q = supabase
      .from("startup_investors")
      .select(COLUMNS, { count: "exact" });
    if (filters.platform) q = q.eq("referral_platform", filters.platform);
    if (filters.q) q = q.or(orIlike(SEARCH_COLUMNS, filters.q));
    return q.order("created_at", { ascending: false }).order("id");
  };

  // Without filters the page query's count already is the table total, so
  // the separate head count is only needed while filtering.
  const filtered = Boolean(filters.platform || filters.q);
  const [totalAllResult, first] = await Promise.all([
    filtered
      ? supabase
          .from("startup_investors")
          .select("id", { count: "exact", head: true })
      : null,
    query().range((filters.page - 1) * pageSize, filters.page * pageSize - 1),
  ]);
  if (totalAllResult?.error) throw totalAllResult.error;

  let result = first;
  const total = result.count ?? 0;
  const totalAll = totalAllResult ? totalAllResult.count : total;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  let page = filters.page;
  // A page past the end (e.g. after deleting) shows the last page instead.
  if (page > totalPages) {
    page = totalPages;
    result = await query().range((page - 1) * pageSize, page * pageSize - 1);
  }
  if (result.error) throw result.error;

  return {
    items: (result.data ?? []).map(toInvestor),
    total,
    totalAll: totalAll ?? 0,
    page,
    pageSize,
    totalPages,
  };
}

/** Distinct referral platforms in use (for the filter), alphabetically. */
export async function getReferralPlatforms(): Promise<string[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("startup_investors")
    .select("referral_platform")
    .not("referral_platform", "is", null)
    .limit(2000);
  if (error) throw error;
  return [
    ...new Set((data ?? []).map((r) => r.referral_platform as string)),
  ].sort((a, b) => a.localeCompare(b, "en", { sensitivity: "base" }));
}

/** Rows in the table (for the CRM card). */
export async function countStartupInvestors(): Promise<number> {
  const supabase = await createClient();
  const { count, error } = await supabase
    .from("startup_investors")
    .select("id", { count: "exact", head: true });
  if (error) throw error;
  return count ?? 0;
}
