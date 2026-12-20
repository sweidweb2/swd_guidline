/**
 * Helpers shared by the server actions in this folder. Not a "use server"
 * file: nothing here is callable from the browser.
 */
import type { z } from "zod";

import { getVerifiedAdminUser } from "@/data/auth";

export type ActionResult =
  | { status: "success" }
  | { status: "error"; message: string }
  | { status: "validation_error"; message: string };

type ErrorResult = { status: "error"; message: string };

export const actionError = (message: string): ErrorResult => ({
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
 * Logs a backend error server-side and returns a safe, generic message for
 * the client, so database / auth internals (constraint names, columns, SQL)
 * never reach it.
 */
export function dbErrorMessage(context: string, error: unknown): string {
  console.error(`[${context}]`, error);
  return limitMessage(error) ?? "Something went wrong. Please try again.";
}

/**
 * True when the database answered and refused the write (the error carries a
 * Postgres / PostgREST code), so nothing was committed. False for a network
 * failure or timeout: the write may have committed even though the response
 * never arrived, so files it references must not be deleted.
 */
export function isDbRejection(error: unknown): boolean {
  if (typeof error !== "object" || error === null) return false;
  const { code } = error as { code?: unknown };
  return typeof code === "string" && code.length > 0;
}

/**
 * Shown when a save is refused because the record changed since the form
 * loaded it (another tab or admin saved first).
 */
export const STALE_MESSAGE =
  "This was changed somewhere else since you opened it. Reload the page to get the latest version, then make your changes again.";

/** Error result for a backend failure (see `dbErrorMessage`). */
export function internalError(
  context: string,
  error: unknown,
  message = "Something went wrong. Please try again.",
): ErrorResult {
  console.error(`[${context}]`, error);
  return actionError(limitMessage(error) ?? message);
}

/**
 * The guard every portal mutation starts with: a session verified with the
 * Auth server (`getUser()`, so revoked sessions fail) and the admin role read
 * from the profile. The proxy also gates every route, but its role check is
 * cached for a few seconds; this one is not.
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
  } as const;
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
