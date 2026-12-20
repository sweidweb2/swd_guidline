// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const updateTag = vi.fn();
vi.mock("next/cache", () => ({
  updateTag,
  unstable_cache: <T>(fn: T) => fn,
}));

const getVerifiedAdminUser = vi.fn();
vi.mock("@/data/auth", () => ({ getVerifiedAdminUser }));

const insert = vi.fn();
const select = vi.fn();
const eq = vi.fn(() => ({ select }));
const update = vi.fn(() => ({ eq }));
const from = vi.fn(() => ({ insert, update }));
vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({ from }),
}));

const { createInspiration, setInspirationStarred } =
  await import("@/actions/inspirations");
const { INSPIRATIONS_TAG } = await import("@/constants/inspirations");

const ADMIN = { id: "admin-1", email: "a@x.com", fullName: "A", isAdmin: true };
const VALID = { path: "example.com", category: "Design" };

beforeEach(() => {
  vi.clearAllMocks();
  vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("createInspiration", () => {
  it("rejects non-admins without touching the database or cache", async () => {
    getVerifiedAdminUser.mockResolvedValue(null);
    await expect(createInspiration(VALID)).resolves.toEqual({
      status: "error",
      message: "You are not allowed to do that",
    });
    expect(from).not.toHaveBeenCalled();
    expect(updateTag).not.toHaveBeenCalled();
  });

  it("returns a validation error for bad input", async () => {
    getVerifiedAdminUser.mockResolvedValue(ADMIN);
    const result = await createInspiration({ path: "", category: "Design" });
    expect(result.status).toBe("validation_error");
    expect(insert).not.toHaveBeenCalled();
  });

  it("inserts as the admin and expires the cached public list", async () => {
    getVerifiedAdminUser.mockResolvedValue(ADMIN);
    insert.mockResolvedValue({ error: null });

    await expect(createInspiration(VALID)).resolves.toEqual({
      status: "success",
    });
    expect(from).toHaveBeenCalledWith("inspirations");
    expect(insert).toHaveBeenCalledWith(
      expect.objectContaining({
        path: expect.stringContaining("example.com"),
        category: "Design",
        created_by: ADMIN.id,
      }),
    );
    expect(updateTag).toHaveBeenCalledExactlyOnceWith(INSPIRATIONS_TAG);
  });

  it("maps duplicate paths to a friendly message", async () => {
    getVerifiedAdminUser.mockResolvedValue(ADMIN);
    insert.mockResolvedValue({ error: { code: "23505", message: "dup" } });
    await expect(createInspiration(VALID)).resolves.toEqual({
      status: "error",
      message: "That path is already saved",
    });
    expect(updateTag).not.toHaveBeenCalled();
  });

  it("hides internal database errors from the client", async () => {
    getVerifiedAdminUser.mockResolvedValue(ADMIN);
    insert.mockResolvedValue({
      error: { code: "42501", message: 'permission denied for table "x"' },
    });
    const result = await createInspiration(VALID);
    expect(result).toEqual({
      status: "error",
      message: "Something went wrong. Please try again.",
    });
  });
});

describe("setInspirationStarred", () => {
  const ID = "6f1c2c1e-6a4b-4f43-9d55-3c1f3f0a9b11";

  it("rejects non-admins without touching the database or cache", async () => {
    getVerifiedAdminUser.mockResolvedValue(null);
    const result = await setInspirationStarred({ id: ID, starred: true });
    expect(result.status).toBe("error");
    expect(from).not.toHaveBeenCalled();
    expect(updateTag).not.toHaveBeenCalled();
  });

  it("rejects a malformed id", async () => {
    getVerifiedAdminUser.mockResolvedValue(ADMIN);
    const result = await setInspirationStarred({ id: "nope", starred: true });
    expect(result.status).toBe("validation_error");
    expect(update).not.toHaveBeenCalled();
  });

  it("updates the flag and expires the cached public list", async () => {
    getVerifiedAdminUser.mockResolvedValue(ADMIN);
    select.mockResolvedValue({ data: [{ id: ID }], error: null });

    await expect(
      setInspirationStarred({ id: ID, starred: true }),
    ).resolves.toEqual({ status: "success" });
    expect(update).toHaveBeenCalledWith({ starred: true });
    expect(eq).toHaveBeenCalledWith("id", ID);
    expect(updateTag).toHaveBeenCalledExactlyOnceWith(INSPIRATIONS_TAG);
  });

  it("reports a missing row instead of pretending it worked", async () => {
    getVerifiedAdminUser.mockResolvedValue(ADMIN);
    select.mockResolvedValue({ data: [], error: null });
    const result = await setInspirationStarred({ id: ID, starred: false });
    expect(result.status).toBe("error");
    expect(updateTag).not.toHaveBeenCalled();
  });

  it("hides internal database errors from the client", async () => {
    getVerifiedAdminUser.mockResolvedValue(ADMIN);
    select.mockResolvedValue({ data: null, error: { message: "boom" } });
    await expect(
      setInspirationStarred({ id: ID, starred: true }),
    ).resolves.toEqual({
      status: "error",
      message: "Something went wrong. Please try again.",
    });
    expect(updateTag).not.toHaveBeenCalled();
  });
});
