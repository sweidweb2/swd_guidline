import { z } from "zod";

import { BACKUP_SOURCES } from "@/constants/backup";
import { isPrivateBackupBucket, isSafeImagePath } from "@/lib/backup/images";

export const backupChunkQuerySchema = z.object({
  source: z.enum(BACKUP_SOURCES),
  page: z.coerce.number().int().min(0).max(100_000),
});

/** At most this many private files are signed per request. */
export const BACKUP_SIGN_BATCH = 100;

/** Body of POST /api/backup/signed-urls. */
export const backupSignRequestSchema = z.object({
  bucket: z.string().refine(isPrivateBackupBucket, "Unknown bucket"),
  paths: z
    .array(z.string().refine(isSafeImagePath, "Unexpected path"))
    .min(1)
    .max(BACKUP_SIGN_BATCH),
});
