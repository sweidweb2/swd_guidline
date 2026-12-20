// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("next/headers", () => ({
  headers: async () => new Headers({ "x-real-ip": "1.2.3.4" }),
}));
const redirect = vi.fn((path: string) => {
  throw new Error(`REDIRECT:${path}`);
});
vi.mock("next/navigation", () => ({ redirect }));

const rpc = vi.fn();
vi.mock("@/lib/supabase/admin", () => ({ createAdminClient: () => ({ rpc }) }));

const auth = { signInWithPassword: vi.fn(), signOut: vi.fn() };
const maybeSingle = vi.fn();
const from = vi.fn(() => ({
  select: () => ({ eq: () => ({ maybeSingle }) }),
}));
vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({ auth, from }),
}));

const { login } = await import("@/actions/auth");

const INPUT = { email: "a@x.com", password: "correct-horse-battery" };

beforeEach(() => {
  vi.clearAllMocks();
  vi.spyOn(console, "error").mockImplementation(() => {});
  rpc.mockResolvedValue({ data: true, error: null });
  auth.signInWithPassword.mockResolvedValue({
    data: { user: { id: "u1" } },
    error: null,
  });
  auth.signOut.mockResolvedValue({ error: null });
});

describe("login (admin-only app)", () => {
  it("signs admins in and redirects to the dashboard", async () => {
    maybeSingle.mockResolvedValue({ data: { role: "admin" }, error: null });
    await expect(login(INPUT)).rejects.toThrow("REDIRECT:/dashboard");
    expect(auth.signOut).not.toHaveBeenCalled();
  });

  it("signs non-admins out with the same message as a wrong password", async () => {
    maybeSingle.mockResolvedValue({ data: { role: "member" }, error: null });
    const wrongPassword = {
      status: "error",
      message: "Invalid email or password",
    };
    await expect(login(INPUT)).resolves.toMatchObject(wrongPassword);
    expect(auth.signOut).toHaveBeenCalledTimes(1);
    expect(redirect).not.toHaveBeenCalled();

    auth.signInWithPassword.mockResolvedValue({
      data: { user: null },
      error: { code: "invalid_credentials", message: "bad" },
    });
    await expect(login(INPUT)).resolves.toMatchObject(wrongPassword);
  });

  it("signs out and returns an error when the profile lookup fails", async () => {
    maybeSingle.mockResolvedValue({ data: null, error: { message: "down" } });
    await expect(login(INPUT)).resolves.toMatchObject({ status: "error" });
    expect(auth.signOut).toHaveBeenCalledTimes(1);
    expect(redirect).not.toHaveBeenCalled();
  });

  it("logs a failed sign-out and still refuses the non-admin", async () => {
    maybeSingle.mockResolvedValue({ data: { role: "member" }, error: null });
    auth.signOut.mockResolvedValue({ error: { message: "network" } });
    await expect(login(INPUT)).resolves.toMatchObject({ status: "error" });
    expect(console.error).toHaveBeenCalledWith("[auth.login.signOut]", {
      message: "network",
    });
  });
});
