import { z } from "zod";

import { STORAGE_TRACKED_BUCKETS } from "@/constants/storage-map";

/** A file to delete from the Storage map (only buckets the app tracks). */
export const deleteStorageFileSchema = z.object({
  bucketId: z.enum(STORAGE_TRACKED_BUCKETS, "Unknown bucket"),
  path: z
    .string()
    .min(3, "Invalid file")
    .max(512, "Invalid file")
    .refine(
      (p) =>
        !p.startsWith("/") &&
        !p.endsWith("/") &&
        !p
          .split("/")
          .some((part) => part === "" || part === "." || part === ".."),
      "Invalid file",
    ),
});

export type DeleteStorageFileInput = z.input<typeof deleteStorageFileSchema>;
