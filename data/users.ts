import { USERS_PAGE_SIZE } from "@/constants/users";
import { createClient } from "@/lib/supabase/server";
import type { PaginatedProfiles, Profile } from "@/types/user";

export type ListUsersResult =
  | { status: "ok"; data: PaginatedProfiles }
  | { status: "error"; message: string };

function parsePage(page: number | undefined) {
  if (!page || Number.isNaN(page) || page < 1) return 1;
  return Math.floor(page);
}

export async function listUsers(
  pageInput?: number,
  pageSize = USERS_PAGE_SIZE,
): Promise<ListUsersResult> {
  const page = parsePage(pageInput);
  const from = (page - 1) * pageSize;

  const supabase = await createClient();
  const { data, error, count } = await supabase
    .from("profiles")
    .select("id, email, full_name, created_at, updated_at", { count: "exact" })
    .order("created_at", { ascending: false })
    .range(from, from + pageSize - 1);

  if (error) {
    // Log the database error; never show its internals in the page.
    console.error("[data.users.list]", error);
    return { status: "error", message: "Could not load users" };
  }

  const total = count ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  return {
    status: "ok",
    data: {
      items: (data ?? []) as Profile[],
      total,
      page: Math.min(page, totalPages),
      pageSize,
      totalPages,
    },
  };
}
