import {
  FREELANCE_PROJECT_STATUS_LABELS,
  FREELANCE_PROJECT_TYPE_LABELS,
  type FreelanceProjectStatus,
  type FreelanceProjectType,
} from "@/constants/freelance-projects";
import type { ProjectTiming } from "@/lib/freelance-projects/dates";
import { timingLabel } from "@/lib/freelance-projects/dates";
import { cn } from "@/lib/utils";

const BASE =
  "inline-flex h-6 shrink-0 items-center gap-1.5 rounded-full px-2.5 text-xs font-medium whitespace-nowrap";

const STATUS_STYLES: Record<FreelanceProjectStatus, string> = {
  lead: "bg-sky-500/10 text-sky-700 dark:text-sky-300",
  in_progress: "bg-primary/10 text-primary",
  on_hold: "bg-amber-500/15 text-amber-800 dark:text-amber-300",
  completed: "bg-emerald-500/15 text-emerald-800 dark:text-emerald-300",
  cancelled: "bg-muted text-muted-foreground",
};

const DOT_STYLES: Record<FreelanceProjectStatus, string> = {
  lead: "bg-sky-500",
  in_progress: "bg-primary",
  on_hold: "bg-amber-500",
  completed: "bg-emerald-500",
  cancelled: "bg-muted-foreground/60",
};

export function StatusBadge({ status }: { status: FreelanceProjectStatus }) {
  return (
    <span className={cn(BASE, STATUS_STYLES[status])}>
      <span
        aria-hidden
        className={cn("size-1.5 rounded-full", DOT_STYLES[status])}
      />
      {FREELANCE_PROJECT_STATUS_LABELS[status]}
    </span>
  );
}

export function TypeBadge({ type }: { type: FreelanceProjectType }) {
  return (
    <span className={cn(BASE, "border border-border text-muted-foreground")}>
      {FREELANCE_PROJECT_TYPE_LABELS[type]}
    </span>
  );
}

function timingStyle(timing: ProjectTiming): string {
  switch (timing.kind) {
    case "late":
    case "overdue":
      return "bg-destructive/10 text-destructive";
    case "on_time":
      return "bg-emerald-500/15 text-emerald-800 dark:text-emerald-300";
    case "due":
      return timing.days <= 3
        ? "bg-amber-500/15 text-amber-800 dark:text-amber-300"
        : "bg-muted text-muted-foreground";
    case "none":
      return "";
  }
}

/** Deadline status (on time, late, overdue, due in…); nothing if none. */
export function TimingBadge({ timing }: { timing: ProjectTiming }) {
  const label = timingLabel(timing);
  if (!label) return null;
  return <span className={cn(BASE, timingStyle(timing))}>{label}</span>;
}
