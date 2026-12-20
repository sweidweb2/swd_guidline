// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const auth = { getClaims: vi.fn(), getUser: vi.fn() };
const maybeSingle = vi.fn();
const from = vi.fn(() => ({
  select: () => ({ eq: () => ({ maybeSingle }) }),
}));

vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({ auth, from }),
}));

const { getCurrentPortalUser, getSessionUserId, getVerifiedAdminUser } =
  await import("@/data/auth");

const USER_ID = "00000000-0000-4000-8000-000000000001";

beforeEach(() => {
  vi.clearAllMocks();
});

describe("getCurrentPortalUser (renders: claims-based)", () => {
  it("returns null without session claims and skips the profile query", async () => {
    auth.getClaims.mockResolvedValue({ data: null });
    await expect(getCurrentPortalUser()).resolves.toBeNull();
    expect(from).not.toHaveBeenCalled();
  });

  it("uses getClaims (no Auth round-trip), never getUser", async () => {
    auth.getClaims.mockResolvedValue({ data: { claims: { sub: USER_ID } } });
    maybeSingle.mockResolvedValue({
      data: { id: USER_ID, email: "a@x.com", full_name: "Ada", role: "member" },
    });
    await getCurrentPortalUser();
    expect(auth.getClaims).toHaveBeenCalledTimes(1);
    expect(auth.getUser).not.toHaveBeenCalled();
  });

  it("maps the profile row and admin role", async () => {
    auth.getClaims.mockResolvedValue({ data: { claims: { sub: USER_ID } } });
    maybeSingle.mockResolvedValue({
      data: { id: USER_ID, email: "a@x.com", full_name: "Ada", role: "admin" },
    });
    await expect(getCurrentPortalUser()).resolves.toEqual({
      id: USER_ID,
      email: "a@x.com",
      fullName: "Ada",
      isAdmin: true,
    });
    expect(from).toHaveBeenCalledWith("profiles");
  });

  it("falls back to claims when the profile row is missing, never admin", async () => {
    auth.getClaims.mockResolvedValue({
      data: {
        claims: {
          sub: USER_ID,
          email: "grace@x.com",
          user_metadata: { full_name: "Grace" },
        },
      },
    });
    maybeSingle.mockResolvedValue({ data: null });
    await expect(getCurrentPortalUser()).resolves.toEqual({
      id: USER_ID,
      email: "grace@x.com",
      fullName: "Grace",
      isAdmin: false,
    });
  });

  it("throws on a profile query error instead of demoting to non-admin", async () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    auth.getClaims.mockResolvedValue({ data: { claims: { sub: USER_ID } } });
    maybeSingle.mockResolvedValue({ data: null, error: { message: "down" } });
    await expect(getCurrentPortalUser()).rejects.toThrow();
    spy.mockRestore();
  });
});

describe("getVerifiedAdminUser (server actions: Auth-verified)", () => {
  it("verifies the session with getUser, not getClaims", async () => {
    auth.getUser.mockResolvedValue({
      data: { user: { id: USER_ID, email: "a@x.com" } },
    });
    maybeSingle.mockResolvedValue({
      data: { id: USER_ID, email: "a@x.com", full_name: "Ada", role: "admin" },
    });
    await expect(getVerifiedAdminUser()).resolves.toMatchObject({
      id: USER_ID,
      isAdmin: true,
    });
    expect(auth.getUser).toHaveBeenCalledTimes(1);
    expect(auth.getClaims).not.toHaveBeenCalled();
  });

  it("returns null for signed-in non-admins", async () => {
    auth.getUser.mockResolvedValue({ data: { user: { id: USER_ID } } });
    maybeSingle.mockResolvedValue({
      data: { id: USER_ID, email: "m@x.com", full_name: "M", role: "member" },
    });
    await expect(getVerifiedAdminUser()).resolves.toBeNull();
  });

  it("returns null (not a throw) when the profile query fails", async () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    auth.getUser.mockResolvedValue({ data: { user: { id: USER_ID } } });
    maybeSingle.mockResolvedValue({ data: null, error: { message: "down" } });
    await expect(getVerifiedAdminUser()).resolves.toBeNull();
    spy.mockRestore();
  });

  it("returns null when signed out", async () => {
    auth.getUser.mockResolvedValue({ data: { user: null } });
    await expect(getVerifiedAdminUser()).resolves.toBeNull();
    expect(from).not.toHaveBeenCalled();
  });
});

describe("getSessionUserId (reads: claims only)", () => {
  it("returns the claims subject without getUser or a profile query", async () => {
    auth.getClaims.mockResolvedValue({ data: { claims: { sub: USER_ID } } });
    await expect(getSessionUserId()).resolves.toBe(USER_ID);
    expect(auth.getUser).not.toHaveBeenCalled();
    expect(from).not.toHaveBeenCalled();
  });

  it("returns null when signed out", async () => {
    auth.getClaims.mockResolvedValue({ data: null });
    await expect(getSessionUserId()).resolves.toBeNull();
  });
});
