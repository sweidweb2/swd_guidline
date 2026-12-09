// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";

const getCurrentPortalUser = vi.fn();
vi.mock("@/data/auth", () => ({ getCurrentPortalUser }));

const { GET } = await import("@/app/api/session/route");

const user = (isAdmin: boolean) => ({
  id: "u1",
  email: "u@x.com",
  fullName: "U",
  isAdmin,
});

beforeEach(() => vi.clearAllMocks());

describe("GET /api/session", () => {
  it.each([
    ["anonymous", null, { authenticated: false, isAdmin: false }],
    ["member", user(false), { authenticated: true, isAdmin: false }],
    ["admin", user(true), { authenticated: true, isAdmin: true }],
  ])("returns the %s summary", async (_label, portalUser, expected) => {
    getCurrentPortalUser.mockResolvedValue(portalUser);
    const res = await GET();
    expect(res.status).toBe(200);
    await expect(res.json()).resolves.toEqual(expected);
  });

  it("is never cached by browsers or CDNs", async () => {
    getCurrentPortalUser.mockResolvedValue(null);
    const res = await GET();
    expect(res.headers.get("cache-control")).toBe("private, no-store");
  });

  it("does not leak user details beyond the two flags", async () => {
    getCurrentPortalUser.mockResolvedValue(user(true));
    const body = await (await GET()).json();
    expect(Object.keys(body).sort()).toEqual(["authenticated", "isAdmin"]);
  });
});
