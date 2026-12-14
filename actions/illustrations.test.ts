// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const revalidatePath = vi.fn();
vi.mock("next/cache", () => ({ revalidatePath }));

const getVerifiedAdminUser = vi.fn();
vi.mock("@/data/auth", () => ({ getVerifiedAdminUser }));

const insert = vi.fn();
const select = vi.fn();
const eq = vi.fn(() => ({ select }));
const update = vi.fn(() => ({ eq }));
const del = vi.fn(() => ({ eq }));
const from = vi.fn(() => ({ insert, update, delete: del }));
vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({ from }),
}));

const { createIllustration, deleteIllustration, updateIllustration } =
  await import("@/actions/illustrations");

const ADMIN = { id: "admin-1", email: "a@x.com", fullName: "A", isAdmin: true };
const ID = "6f1c2c1e-6a4b-4f43-9d55-3c1f3f0a9b11";
const VALID = { name: "Empty inbox", svg: '<svg viewBox="0 0 1 1"></svg>' };
const GENERIC = "Something went wrong. Please try again.";

beforeEach(() => {
  vi.clearAllMocks();
  vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("illustration actions", () => {
  it("reject non-admins without touching the database", async () => {
    getVerifiedAdminUser.mockResolvedValue(null);
    for (const result of [
      await createIllustration(VALID),
      await updateIllustration(ID, VALID),
      await deleteIllustration(ID),
    ]) {
      expect(result.status).toBe("error");
    }
    expect(from).not.toHaveBeenCalled();
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it("validate input before writing", async () => {
    getVerifiedAdminUser.mockResolvedValue(ADMIN);
    const bad = await createIllustration({ name: "Ok", svg: "<p>no</p>" });
    expect(bad.status).toBe("validation_error");
    const badId = await deleteIllustration("nope");
    expect(badId.status).toBe("validation_error");
    expect(from).not.toHaveBeenCalled();
  });

  it("creates as the admin and revalidates /media", async () => {
    getVerifiedAdminUser.mockResolvedValue(ADMIN);
    insert.mockResolvedValue({ error: null });
    await expect(createIllustration(VALID)).resolves.toEqual({
      status: "success",
    });
    expect(insert).toHaveBeenCalledWith({ ...VALID, created_by: ADMIN.id });
    expect(revalidatePath).toHaveBeenCalledTimes(2);
    expect(revalidatePath).toHaveBeenCalledWith("/media/illustrations");
    expect(revalidatePath).toHaveBeenCalledWith("/media");
  });

  it("updates and deletes by id", async () => {
    getVerifiedAdminUser.mockResolvedValue(ADMIN);
    select.mockResolvedValue({ data: [{ id: ID }], error: null });

    await expect(updateIllustration(ID, VALID)).resolves.toEqual({
      status: "success",
    });
    expect(update).toHaveBeenCalledWith(VALID);
    await expect(deleteIllustration(ID)).resolves.toEqual({
      status: "success",
    });
    expect(del).toHaveBeenCalled();
    expect(eq).toHaveBeenCalledWith("id", ID);
    expect(revalidatePath).toHaveBeenCalledTimes(4);
  });

  it("reports a missing row", async () => {
    getVerifiedAdminUser.mockResolvedValue(ADMIN);
    select.mockResolvedValue({ data: [], error: null });
    const result = await deleteIllustration(ID);
    expect(result.status).toBe("error");
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it("hides internal database errors", async () => {
    getVerifiedAdminUser.mockResolvedValue(ADMIN);
    insert.mockResolvedValue({ error: { message: "boom" } });
    await expect(createIllustration(VALID)).resolves.toEqual({
      status: "error",
      message: GENERIC,
    });
  });
});
