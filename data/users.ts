import { match, P } from "ts-pattern";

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
  const to = from + pageSize - 1;

  const supabase = await createClient();
  const { data, error, count } = await supabase
    .from("profiles")
    .select("id, email, full_name, created_at, updated_at", { count: "exact" })
    .order("created_at", { ascending: false })
    .range(from, to);

  return match({ error, data, count })
    .with({ error: P.not(P.nullish) }, ({ error: err }) => ({
      status: "error" as const,
      message: err.message,
    }))
    .otherwise(({ data: rows, count: totalCount }) => {
      const total = totalCount ?? 0;
      const totalPages = Math.max(1, Math.ceil(total / pageSize) || 1);
      const safePage = Math.min(page, totalPages);
      return {
        status: "ok" as const,
        data: {
          items: (rows ?? []) as Profile[],
          total,
          page: safePage,
          pageSize,
          totalPages,
        },
      };
    });
}
