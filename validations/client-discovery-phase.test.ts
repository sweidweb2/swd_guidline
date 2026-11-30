import { describe, expect, it } from "vitest";

import { PHASE_LIMITS } from "@/constants/client-discovery";
import {
  deletePhaseSchema,
  phaseFormSchema,
  updatePhaseSchema,
} from "@/validations/client-discovery-phase";

const valid = {
  name: "Kickoff call",
  orderNumber: 1,
  description: "<p>Hi</p>",
};

describe("phaseFormSchema", () => {
  it("accepts a valid phase and trims the name", () => {
    const parsed = phaseFormSchema.parse({ ...valid, name: "  Kickoff  " });
    expect(parsed.name).toBe("Kickoff");
  });

  it("enforces name length", () => {
    expect(phaseFormSchema.safeParse({ ...valid, name: "a" }).success).toBe(
      false,
    );
    expect(
      phaseFormSchema.safeParse({
        ...valid,
        name: "a".repeat(PHASE_LIMITS.nameMax + 1),
      }).success,
    ).toBe(false);
  });

  it("enforces a whole order number in range", () => {
    for (const orderNumber of [-1, 1000, 1.5, Number.NaN]) {
      expect(phaseFormSchema.safeParse({ ...valid, orderNumber }).success).toBe(
        false,
      );
    }
    for (const orderNumber of [0, 999]) {
      expect(phaseFormSchema.safeParse({ ...valid, orderNumber }).success).toBe(
        true,
      );
    }
  });

  it("allows an empty description but caps its length", () => {
    expect(
      phaseFormSchema.safeParse({ ...valid, description: "" }).success,
    ).toBe(true);
    expect(
      phaseFormSchema.safeParse({
        ...valid,
        description: "a".repeat(PHASE_LIMITS.descriptionMax + 1),
      }).success,
    ).toBe(false);
  });
});

describe("update/delete schemas", () => {
  it("require a uuid id", () => {
    expect(updatePhaseSchema.safeParse({ ...valid, id: "1" }).success).toBe(
      false,
    );
    expect(
      deletePhaseSchema.safeParse({
        id: "4f1c2d1e-8a9b-4c3d-9e8f-1a2b3c4d5e6f",
      }).success,
    ).toBe(true);
  });
});
