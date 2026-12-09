import { describe, expect, it } from "vitest";

import { updateUserSchema } from "@/validations/user";

const base = {
  id: "00000000-0000-4000-8000-000000000000",
  fullName: "Ada Lovelace",
  email: "ada@example.com",
};

describe("updateUserSchema password", () => {
  it("accepts blank or missing password (keep current)", () => {
    expect(updateUserSchema.safeParse({ ...base, password: "" }).success).toBe(
      true,
    );
    expect(updateUserSchema.safeParse(base).success).toBe(true);
  });

  it("rejects short passwords with the min-length message", () => {
    const result = updateUserSchema.safeParse({ ...base, password: "short" });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.message).toBe(
      "Password must be at least 8 characters",
    );
  });

  it("accepts a valid new password", () => {
    expect(
      updateUserSchema.safeParse({ ...base, password: "longenough" }).success,
    ).toBe(true);
  });
});
