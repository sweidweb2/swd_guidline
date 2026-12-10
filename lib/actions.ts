import type { z } from "zod";

import { getVerifiedAdminUser } from "@/data/auth";

export type ActionResult =
  | { status: "success" }
  | { status: "error"; message: string }
  | { status: "validation_error"; message: string };

type ActionFailure = Exclude<ActionResult, { status: "success" }>;

export const actionError = (message: string): ActionFailure => ({
  status: "error",
  message,
});

/**
 * 54000 = a row-limit trigger (enforce_row_limits migration); its message is
 * written by us ("You can have at most 20 CVs") and safe to show.
 */
function limitMessage(error: unknown): string | null {
  if (typeof error !== "object" || error === null) return null;
  const { code, message } = error as { code?: unknown; message?: unknown };
  return code === "54000" && typeof message === "string" ? message : null;
}

/**
 * Log the raw backend error server-side and return a generic message, so
 * database / auth internals (constraint names, columns, SQL) never reach the
 * client.
 */
export function internalError(
  context: string,
  error: unknown,
  message = "Something went wrong. Please try again.",
): ActionFailure {
  console.error(`[${context}]`, error);
  return actionError(limitMessage(error) ?? message);
}

/**
 * Logs a backend error server-side and returns a safe, generic message for
 * the client (for actions with their own result types).
 */
export function dbErrorMessage(context: string, error: unknown): string {
  console.error(`[${context}]`, error);
  return limitMessage(error) ?? "Something went wrong. Please try again.";
}

/**
 * Signed-in **admin**, or an error result to return from the action.
 * Being signed in is not enough — every portal mutation needs the admin role.
 */
export async function requireAdminUser() {
  const user = await getVerifiedAdminUser();
  return user
    ? ({ ok: true, user } as const)
    : ({
        ok: false,
        result: actionError("You are not allowed to do that"),
      } as const);
}

/** Validation failure result: the first zod issue's message, else `fallback`. */
export function validationError(
  error: { issues: { message: string }[] },
  fallback = "Invalid data",
) {
  return {
    status: "validation_error",
    message: error.issues[0]?.message ?? fallback,
  } as const satisfies ActionFailure;
}

/** Validate action input; on failure, the first issue becomes the result message. */
export function parseInput<S extends z.ZodType>(
  schema: S,
  input: unknown,
  fallback: string,
) {
  const parsed = schema.safeParse(input);
  if (parsed.success) return { ok: true, data: parsed.data } as const;
  return {
    ok: false,
    result: validationError(parsed.error, fallback),
  } as const;
}
