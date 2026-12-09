"use server";

import { revalidatePath } from "next/cache";
import { match, P } from "ts-pattern";

import { ROUTES } from "@/constants/routes";
import { getVerifiedAdminUser } from "@/data/auth";
import { dbErrorMessage } from "@/lib/actions";
import { CLIENT_DISCOVERY_ID } from "@/data/client-discovery";
import { isRichTextEmpty, sanitizeRichText } from "@/lib/rich-text/sanitize";
import { createClient } from "@/lib/supabase/server";
import {
  updateClientDiscoverySchema,
  type UpdateClientDiscoveryInput,
} from "@/validations/client-discovery";

export type ClientDiscoveryActionResult =
  | { status: "success"; description: string }
  | { status: "error"; message: string }
  | { status: "validation_error"; message: string };

export async function updateClientDiscovery(
  input: UpdateClientDiscoveryInput,
): Promise<ClientDiscoveryActionResult> {
  const user = await getVerifiedAdminUser();
  if (!user)
    return { status: "error", message: "You are not allowed to do that" };

  const parsed = updateClientDiscoverySchema.safeParse(input);
  if (!parsed.success) {
    return {
      status: "validation_error",
      message: parsed.error.issues[0]?.message ?? "Invalid data",
    };
  }

  const description = isRichTextEmpty(parsed.data.description)
    ? ""
    : sanitizeRichText(parsed.data.description);

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("client_discovery")
    .update({
      name: parsed.data.name,
      description,
      updated_by: user.id,
    })
    .eq("id", CLIENT_DISCOVERY_ID)
    .select("id")
    .maybeSingle();

  return match({ data, error })
    .with({ error: P.not(P.nullish) }, ({ error: err }) => ({
      status: "error" as const,
      message: dbErrorMessage("actions.client-discovery", err),
    }))
    .with({ data: P.nullish }, () => ({
      status: "error" as const,
      message: "Nothing was saved — the page content is missing",
    }))
    .otherwise(() => {
      revalidatePath(ROUTES.clientDiscovery);
      return { status: "success" as const, description };
    });
}
