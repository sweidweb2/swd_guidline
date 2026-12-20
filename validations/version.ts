import { z } from "zod";

/**
 * The record's `updated_at` exactly as it was loaded (the database's own
 * string, microseconds included). A save sends it back and only applies when
 * the row still has that value, so edits made elsewhere aren't overwritten.
 */
export const updatedAtSchema = z.string().min(1).max(64);
