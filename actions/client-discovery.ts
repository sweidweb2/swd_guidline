"use server";

import { revalidatePath } from "next/cache";
import { match, P } from "ts-pattern";

import { ROUTES } from "@/constants/routes";
import {
  internalError,
  requireAdminUser,
  validationError,
} from "@/actions/_shared";
import { CLIENT_DISCOVERY_ID } from "@/constants/client-discovery";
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
  const auth = await requireAdminUser();
  if (!auth.ok) return auth.result;
  const { user } = auth;

  const parsed = updateClientDiscoverySchema.safeParse(input);
  if (!parsed.success) {
    return validationError(parsed.error);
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
    .with({ error: P.not(P.nullish) }, ({ error: err }) =>
      internalError("actions.client-discovery", err),
    )
    .with({ data: P.nullish }, () => ({
      status: "error" as const,
      message: "Nothing was saved — the page content is missing",
    }))
    .otherwise(() => {
      revalidatePath(ROUTES.clientDiscovery);
      return { status: "success" as const, description };
    });
}
