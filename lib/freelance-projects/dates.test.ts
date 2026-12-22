import { describe, expect, it } from "vitest";

import {
  daysBetween,
  formatDate,
  projectTiming,
  timingLabel,
  todayIso,
} from "@/lib/freelance-projects/dates";

describe("dates", () => {
  it("counts whole days across months and years", () => {
    expect(daysBetween("2026-12-30", "2027-01-02")).toBe(3);
    expect(daysBetween("2026-03-01", "2026-02-28")).toBe(-1);
  });

  it("formats and reads today in UTC", () => {
    expect(formatDate("2026-12-01")).toBe("Dec 1, 2026");
    expect(formatDate("nope")).toBe("nope");
    expect(todayIso(new Date("2026-12-22T23:30:00Z"))).toBe("2026-12-22");
  });
});

describe("projectTiming", () => {
  const today = "2026-12-22";

  it("has nothing to say without a deadline or when cancelled", () => {
    expect(
      projectTiming(
        { status: "lead", deadline: null, completedAt: null },
        today,
      ),
    ).toEqual({ kind: "none" });
    expect(
      projectTiming(
        { status: "cancelled", deadline: "2026-01-01", completedAt: null },
        today,
      ),
    ).toEqual({ kind: "none" });
  });

  it("compares the finish date with the deadline", () => {
    const early = projectTiming(
      {
        status: "completed",
        deadline: "2026-12-10",
        completedAt: "2026-12-07",
      },
      today,
    );
    expect(early).toEqual({ kind: "on_time", daysEarly: 3 });
    expect(timingLabel(early)).toBe("On time · 3 days early");

    const late = projectTiming(
      {
        status: "completed",
        deadline: "2026-12-10",
        completedAt: "2026-12-11",
      },
      today,
    );
    expect(timingLabel(late)).toBe("Finished 1 day late");
  });

  it("tracks open projects against today", () => {
    expect(
      timingLabel(
        projectTiming(
          { status: "in_progress", deadline: "2026-12-20", completedAt: null },
          today,
        ),
      ),
    ).toBe("Overdue by 2 days");
    expect(
      timingLabel(
        projectTiming(
          { status: "on_hold", deadline: today, completedAt: null },
          today,
        ),
      ),
    ).toBe("Due today");
  });
});
