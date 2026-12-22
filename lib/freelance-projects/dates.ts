import type { FreelanceProject } from "@/types/freelance-project";

const DAY_MS = 86_400_000;

/** "2026-12-01" → UTC midnight (ms), or NaN if malformed. */
function toUtc(date: string): number {
  const [y, m, d] = date.split("-").map(Number);
  if (!y || !m || !d) return Number.NaN;
  return Date.UTC(y, m - 1, d);
}

/** Whole days from `from` to `to` (both YYYY-MM-DD); negative if earlier. */
export function daysBetween(from: string, to: string): number {
  return Math.round((toUtc(to) - toUtc(from)) / DAY_MS);
}

/** Today as YYYY-MM-DD (UTC). */
export function todayIso(now: Date = new Date()): string {
  return now.toISOString().slice(0, 10);
}

const FORMAT = new Intl.DateTimeFormat("en-US", {
  year: "numeric",
  month: "short",
  day: "numeric",
  timeZone: "UTC",
});

/** "2026-12-01" → "Dec 1, 2026" (the same on server and client). */
export function formatDate(date: string): string {
  const ms = toUtc(date);
  return Number.isNaN(ms) ? date : FORMAT.format(ms);
}

export type ProjectTiming =
  | { kind: "none" }
  /** Completed on or before the deadline. */
  | { kind: "on_time"; daysEarly: number }
  /** Completed after the deadline. */
  | { kind: "late"; days: number }
  /** Still open and the deadline has passed. */
  | { kind: "overdue"; days: number }
  /** Still open; due in `days` (0 = today). */
  | { kind: "due"; days: number };

/** How a project stands against its deadline, as of `today`. */
export function projectTiming(
  project: Pick<FreelanceProject, "status" | "deadline" | "completedAt">,
  today: string,
): ProjectTiming {
  const { status, deadline, completedAt } = project;
  if (!deadline || status === "cancelled") return { kind: "none" };

  if (status === "completed") {
    if (!completedAt) return { kind: "none" };
    const diff = daysBetween(deadline, completedAt);
    return diff > 0
      ? { kind: "late", days: diff }
      : { kind: "on_time", daysEarly: -diff };
  }

  const left = daysBetween(today, deadline);
  return left < 0
    ? { kind: "overdue", days: -left }
    : { kind: "due", days: left };
}

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

/** Short label for a timing, or null when there is nothing to show. */
export function timingLabel(timing: ProjectTiming): string | null {
  switch (timing.kind) {
    case "none":
      return null;
    case "on_time":
      return timing.daysEarly > 0
        ? `On time · ${plural(timing.daysEarly, "day")} early`
        : "On time";
    case "late":
      return `Finished ${plural(timing.days, "day")} late`;
    case "overdue":
      return `Overdue by ${plural(timing.days, "day")}`;
    case "due":
      return timing.days === 0
        ? "Due today"
        : `Due in ${plural(timing.days, "day")}`;
  }
}
