"use server";

import { revalidatePath } from "next/cache";
import { match, P } from "ts-pattern";

import { ROUTES } from "@/constants/routes";
import {
  actionError,
  internalError,
  requireAdminUser,
  STALE_MESSAGE,
  validationError,
} from "@/actions/_shared";
import { CLIENT_DISCOVERY_ID } from "@/constants/client-discovery";
import { isRichTextEmpty, sanitizeRichText } from "@/lib/rich-text/sanitize";
import { createClient } from "@/lib/supabase/server";
import {
  updateClientDiscoverySchema,
  type UpdateClientDiscoveryInput,
} from "@/validations/client-discovery";
import { updatedAtSchema } from "@/validations/version";

export type ClientDiscoveryActionResult =
  | { status: "success"; description: string; updatedAt: string }
  | { status: "error"; message: string }
  | { status: "validation_error"; message: string };

export async function updateClientDiscovery(
  input: UpdateClientDiscoveryInput,
  /** `updatedAt` of the content the form loaded (see updatedAtSchema). */
  updatedAt: string,
): Promise<ClientDiscoveryActionResult> {
  const auth = await requireAdminUser();
  if (!auth.ok) return auth.result;
  const { user } = auth;

  const parsed = updateClientDiscoverySchema.safeParse(input);
  if (!parsed.success) {
    return validationError(parsed.error);
  }
  const version = updatedAtSchema.safeParse(updatedAt);
  if (!version.success) return actionError(STALE_MESSAGE);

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
    // Only if nobody saved since the form loaded it (no lost update).
    .eq("updated_at", version.data)
    .select("id, updated_at")
    .maybeSingle();

  return match({ data, error })
    .with({ error: P.not(P.nullish) }, ({ error: err }) =>
      internalError("actions.client-discovery", err),
    )
    .with({ data: P.nullish }, () => actionError(STALE_MESSAGE))
    .with({ data: P.not(P.nullish) }, ({ data: row }) => {
      revalidatePath(ROUTES.clientDiscovery);
      return {
        status: "success" as const,
        description,
        updatedAt: row.updated_at,
      };
    })
    .exhaustive();
}
