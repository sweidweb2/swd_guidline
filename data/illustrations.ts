import { createClient } from "@/lib/supabase/server";
import type { Illustration } from "@/types/illustration";

/** Illustrations for the media page, newest first. */
export async function getIllustrations(): Promise<Illustration[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("illustrations")
    .select("id, name, svg")
    .order("created_at", { ascending: false });

  if (error) throw error;
  return data ?? [];
}
