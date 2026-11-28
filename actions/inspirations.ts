"use server";

import { revalidatePath } from "next/cache";
import { match, P } from "ts-pattern";

import { publicPath } from "@/constants/routes";
import { getAuthUser } from "@/data/auth";
import { createClient } from "@/lib/supabase/server";
import {
  createInspirationSchema,
  type CreateInspirationInput,
} from "@/validations/inspiration";

export type InspirationActionResult =
  | { status: "success" }
  | { status: "error"; message: string }
  | { status: "validation_error"; message: string };

async function requireAuthUser() {
  const user = await getAuthUser();
  if (!user) {
    return { status: "error" as const, message: "You must be signed in" };
  }
  return { status: "ok" as const, user };
}

export async function createInspiration(
  input: CreateInspirationInput,
): Promise<InspirationActionResult> {
  const auth = await requireAuthUser();
  if (auth.status !== "ok") return auth;

  const parsed = createInspirationSchema.safeParse(input);
  if (!parsed.success) {
    return {
      status: "validation_error",
      message: parsed.error.issues[0]?.message ?? "Invalid inspiration data",
    };
  }

  const supabase = await createClient();
  const { error } = await supabase.from("inspirations").insert({
    path: parsed.data.path,
    category: parsed.data.category,
    created_by: auth.user.id,
  });

  return match({ error })
    .with({ error: P.not(P.nullish) }, ({ error: err }) => {
      if (err.code === "23505") {
        return {
          status: "error" as const,
          message: "That path is already saved",
        };
      }
      return { status: "error" as const, message: err.message };
    })
    .otherwise(() => {
      revalidatePath(publicPath("inspirations"));
      return { status: "success" as const };
    });
}
