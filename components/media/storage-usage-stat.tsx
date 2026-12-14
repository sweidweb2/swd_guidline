import { HardDriveIcon } from "lucide-react";

import {
  STORAGE_DANGER_RATIO,
  STORAGE_QUOTA_BYTES,
  STORAGE_QUOTA_LABEL,
  STORAGE_WARN_RATIO,
} from "@/constants/storage";
import type { StorageUsage } from "@/data/storage";
import { formatBytes } from "@/lib/inspiration-images/image-math";
import { cn } from "@/lib/utils";

/** Compact "used / quota" meter for the edit bar (all buckets combined). */
export function StorageUsageStat({ usage }: { usage: StorageUsage }) {
  const ratio = usage.totalBytes / STORAGE_QUOTA_BYTES;
  const percent = Math.min(100, ratio * 100);
  const level =
    ratio >= STORAGE_DANGER_RATIO
      ? "danger"
      : ratio >= STORAGE_WARN_RATIO
        ? "warn"
        : "ok";
  const used = usage.totalBytes === 0 ? "0 MB" : formatBytes(usage.totalBytes);
  const breakdown = usage.buckets
    .map((b) => `${b.id}: ${formatBytes(b.bytes)} (${b.objects} files)`)
    .join("\n");

  return (
    <div
      role="meter"
      aria-label="Storage used"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(percent)}
      aria-valuetext={`${used} of ${STORAGE_QUOTA_LABEL}`}
      title={`Supabase storage (all buckets)\n${breakdown}`}
      className="flex items-center gap-2 rounded-lg border border-border bg-background/70 px-2.5 py-1.5 text-xs"
    >
      <HardDriveIcon
        aria-hidden
        className={cn(
          "size-3.5",
          level === "ok" && "text-primary",
          level === "warn" && "text-amber-500",
          level === "danger" && "text-destructive",
        )}
      />
      <span className="font-medium whitespace-nowrap text-foreground tabular-nums">
        {used}
        <span className="text-muted-foreground"> / {STORAGE_QUOTA_LABEL}</span>
      </span>
      <span
        aria-hidden
        className="hidden h-1.5 w-16 overflow-hidden rounded-full bg-muted sm:block"
      >
        <span
          className={cn(
            "block h-full rounded-full",
            level === "ok" && "bg-primary",
            level === "warn" && "bg-amber-500",
            level === "danger" && "bg-destructive",
          )}
          style={{ width: `${Math.max(percent, usage.totalBytes ? 2 : 0)}%` }}
        />
      </span>
    </div>
  );
}
