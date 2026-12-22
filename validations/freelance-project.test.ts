import { describe, expect, it } from "vitest";

import { FREELANCE_PROJECT_LIMITS as L } from "@/constants/freelance-projects";
import {
  freelanceProjectIdSchema,
  freelanceProjectSchema,
  type FreelanceProjectInput,
} from "@/validations/freelance-project";

const valid: FreelanceProjectInput = {
  clientName: "Acme",
  clientNumber: "",
  niche: "",
  name: "Clinic booking",
  description: "",
  type: "web",
  status: "lead",
  startDate: "2026-12-01",
  deadline: "",
  completedAt: "",
  repoUrl: "",
  liveUrl: "",
  notes: "",
};

const parse = (patch: Partial<FreelanceProjectInput>) =>
  freelanceProjectSchema.safeParse({ ...valid, ...patch });

describe("freelanceProjectSchema", () => {
  it("normalizes text and turns empty optional fields into null", () => {
    const result = freelanceProjectSchema.parse({
      ...valid,
      clientName: "  Acme \n Corp ",
      niche: " Health ",
    });
    expect(result).toMatchObject({
      clientName: "Acme Corp",
      niche: "Health",
      clientNumber: null,
      description: null,
      deadline: null,
      completedAt: null,
      repoUrl: null,
      liveUrl: null,
      notes: null,
    });
  });

  it("requires client name, project name and start date", () => {
    expect(parse({ clientName: "  " }).success).toBe(false);
    expect(parse({ name: "" }).success).toBe(false);
    expect(parse({ startDate: "" }).success).toBe(false);
  });

  it("enforces length limits", () => {
    expect(parse({ name: "x".repeat(L.nameMax + 1) }).success).toBe(false);
    expect(
      parse({ description: "x".repeat(L.descriptionMax + 1) }).success,
    ).toBe(false);
    expect(parse({ notes: "x".repeat(L.notesMax + 1) }).success).toBe(false);
  });

  it("checks the client number", () => {
    expect(parse({ clientNumber: "+961 70 123 456" }).success).toBe(true);
    expect(parse({ clientNumber: "555-010-2000" }).success).toBe(true);
    expect(parse({ clientNumber: "call me" }).success).toBe(false);
    expect(parse({ clientNumber: "12" }).success).toBe(false);
  });

  it("only accepts known types and statuses", () => {
    expect(parse({ type: "desktop_mobile" }).success).toBe(true);
    expect(parse({ type: "spaceship" as never }).success).toBe(false);
    expect(parse({ status: "done" as never }).success).toBe(false);
  });

  it("adds https:// to bare URLs and rejects bad ones", () => {
    const result = freelanceProjectSchema.parse({
      ...valid,
      repoUrl: "github.com/me/app",
    });
    expect(result.repoUrl).toBe("https://github.com/me/app");
    expect(parse({ liveUrl: "javascript:alert(1)" }).success).toBe(false);
    expect(parse({ liveUrl: "localhost" }).success).toBe(false);
  });

  it("keeps dates in order", () => {
    expect(parse({ startDate: "2026-13-01" }).success).toBe(false);
    expect(parse({ deadline: "2026-11-30" }).success).toBe(false);
    expect(parse({ deadline: "2026-12-01" }).success).toBe(true);
  });

  it("needs a completion date only when completed, and drops it otherwise", () => {
    expect(parse({ status: "completed" }).success).toBe(false);
    expect(
      parse({ status: "completed", completedAt: "2026-11-01" }).success,
    ).toBe(false);
    const done = freelanceProjectSchema.parse({
      ...valid,
      status: "completed",
      completedAt: "2026-12-20",
    });
    expect(done.completedAt).toBe("2026-12-20");
    const active = freelanceProjectSchema.parse({
      ...valid,
      status: "in_progress",
      completedAt: "2026-12-20",
    });
    expect(active.completedAt).toBeNull();
  });
});

describe("freelanceProjectIdSchema", () => {
  it("only accepts uuids", () => {
    expect(freelanceProjectIdSchema.safeParse("1").success).toBe(false);
    expect(
      freelanceProjectIdSchema.safeParse("6f1c2c1e-6a4b-4f43-9d55-3c1f3f0a9b11")
        .success,
    ).toBe(true);
  });
});
