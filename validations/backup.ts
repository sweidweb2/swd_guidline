import { z } from "zod";

import { BACKUP_SOURCES } from "@/constants/backup";

export const backupChunkQuerySchema = z.object({
  source: z.enum(BACKUP_SOURCES),
  page: z.coerce.number().int().min(0).max(100_000),
});
