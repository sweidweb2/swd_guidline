import {
  STORAGE_DANGER_RATIO,
  STORAGE_MAP_LIMIT_BYTES,
  STORAGE_MAP_LIMIT_LABEL,
  STORAGE_WARN_RATIO,
} from "@/constants/storage";
import type { StorageUsage } from "@/data/storage";
import { formatBytes } from "@/lib/format-bytes";
import { cn } from "@/lib/utils";

/** One colour per bucket, in order. */
const SEGMENT_COLORS = [
  "bg-sky-500",
  "bg-emerald-500",
  "bg-violet-500",
  "bg-amber-500",
  "bg-rose-500",
];

/** Used space against the 10 GB limit, split by bucket. */
export function StorageUsageBar({ usage }: { usage: StorageUsage }) {
  const ratio = usage.totalBytes / STORAGE_MAP_LIMIT_BYTES;
  const percent = ratio * 100;
  const level =
    ratio >= STORAGE_DANGER_RATIO
      ? "danger"
      : ratio >= STORAGE_WARN_RATIO
        ? "warn"
        : "ok";
  const used = usage.totalBytes === 0 ? "0 MB" : formatBytes(usage.totalBytes);
  const free = Math.max(0, STORAGE_MAP_LIMIT_BYTES - usage.totalBytes);
  const shown = usage.buckets.filter((b) => b.bytes > 0);
  const percentLabel =
    percent > 0 && percent < 0.1 ? "< 0.1%" : `${percent.toFixed(1)}%`;

  return (
    <section
      aria-label="Storage usage"
      className={cn(
        "rounded-xl border border-border/80 bg-card p-4 sm:p-5",
        level === "warn" && "border-amber-500/50",
        level === "danger" && "border-destructive/50",
      )}
    >
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <p className="text-sm font-medium text-muted-foreground">
          Storage used
        </p>
        <p className="text-sm text-muted-foreground tabular-nums">
          {formatBytes(free)} free
        </p>
      </div>
      <p className="mt-1 text-2xl font-semibold text-foreground tabular-nums">
        {used}{" "}
        <span className="text-base font-normal text-muted-foreground">
          of {STORAGE_MAP_LIMIT_LABEL} · {percentLabel}
        </span>
      </p>

      <div
        role="meter"
        aria-label="Storage used"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.min(100, Math.round(percent * 10) / 10)}
        aria-valuetext={`${used} of ${STORAGE_MAP_LIMIT_LABEL} (${percentLabel})`}
        className="mt-3 flex h-2.5 w-full overflow-hidden rounded-full bg-muted"
      >
        {level === "ok" ? (
          shown.map((bucket, i) => (
            <span
              key={bucket.id}
              title={`${bucket.id}: ${formatBytes(bucket.bytes)}`}
              className={cn(
                "h-full first:rounded-l-full last:rounded-r-full",
                SEGMENT_COLORS[i % SEGMENT_COLORS.length],
              )}
              style={{
                // Keep tiny buckets visible as a sliver.
                width: `${Math.max((bucket.bytes / STORAGE_MAP_LIMIT_BYTES) * 100, 0.6)}%`,
              }}
            />
          ))
        ) : (
          <span
            className={cn(
              "h-full rounded-full",
              level === "warn" ? "bg-amber-500" : "bg-destructive",
            )}
            style={{ width: `${Math.min(100, percent)}%` }}
          />
        )}
      </div>

      {shown.length > 0 ? (
        <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5 text-xs text-muted-foreground">
          {shown.map((bucket, i) => (
            <li key={bucket.id} className="flex items-center gap-1.5">
              <span
                aria-hidden
                className={cn(
                  "size-2 rounded-full",
                  SEGMENT_COLORS[i % SEGMENT_COLORS.length],
                )}
              />
              <span className="font-mono">{bucket.id}</span>
              <span className="tabular-nums">{formatBytes(bucket.bytes)}</span>
            </li>
          ))}
        </ul>
      ) : null}
      {level !== "ok" ? (
        <p
          className={cn(
            "mt-3 text-xs font-medium",
            level === "warn"
              ? "text-amber-700 dark:text-amber-400"
              : "text-destructive",
          )}
        >
          {level === "warn"
            ? "Over 70% used — consider deleting unused files."
            : "Over 90% used — uploads may soon fail."}
        </p>
      ) : null}
    </section>
  );
}
