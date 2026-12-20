// @vitest-environment node
import { AuthRetryableFetchError } from "@supabase/supabase-js";
import { NextRequest } from "next/server";
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";

const getClaims = vi.fn();
const maybeSingle = vi.fn();
const from = vi.fn(() => ({
  select: () => ({ eq: () => ({ maybeSingle }) }),
}));
const createServerClient = vi.fn((...args: unknown[]) => ({
  auth: { getClaims },
  from,
  args,
}));
vi.mock("@supabase/ssr", () => ({ createServerClient }));

vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "http://supabase.test");
vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "anon");

const { updateSession, clearAdminCache } =
  await import("@/lib/supabase/middleware");

const request = () => new NextRequest(new URL("http://localhost:3000/"));
const signedIn = (sub = "u1", session_id = "s1") =>
  getClaims.mockResolvedValue({ data: { claims: { sub, session_id } } });

let consoleError: ReturnType<typeof vi.spyOn>;
beforeEach(() => {
  vi.clearAllMocks();
  clearAdminCache();
  consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
});
afterAll(() => vi.unstubAllEnvs());

describe("updateSession", () => {
  it("is signed out without claims and skips the profile query", async () => {
    getClaims.mockResolvedValue({ data: null, error: null });
    await expect(updateSession(request())).resolves.toMatchObject({
      user: null,
      isAdmin: false,
      unavailable: false,
    });
    expect(from).not.toHaveBeenCalled();
  });

  it("detects admins and caches the role per session", async () => {
    signedIn();
    maybeSingle.mockResolvedValue({ data: { role: "admin" }, error: null });
    await expect(updateSession(request())).resolves.toMatchObject({
      user: { id: "u1" },
      isAdmin: true,
      unavailable: false,
    });
    await updateSession(request());
    expect(maybeSingle).toHaveBeenCalledTimes(1);
  });

  it("treats members and missing profiles as non-admins", async () => {
    signedIn();
    maybeSingle.mockResolvedValue({ data: { role: "member" }, error: null });
    await expect(updateSession(request())).resolves.toMatchObject({
      isAdmin: false,
      unavailable: false,
    });
    signedIn("u2");
    maybeSingle.mockResolvedValue({ data: null, error: null });
    await expect(updateSession(request())).resolves.toMatchObject({
      isAdmin: false,
      unavailable: false,
    });
  });

  it("reports a profile DB error as unavailable, logs it, and doesn't cache it", async () => {
    signedIn();
    maybeSingle.mockResolvedValueOnce({ data: null, error: { message: "x" } });
    await expect(updateSession(request())).resolves.toMatchObject({
      isAdmin: false,
      unavailable: true,
    });
    expect(consoleError).toHaveBeenCalled();

    maybeSingle.mockResolvedValueOnce({ data: { role: "admin" }, error: null });
    await expect(updateSession(request())).resolves.toMatchObject({
      isAdmin: true,
      unavailable: false,
    });
  });

  it("reports a network/timeout Auth error as unavailable", async () => {
    getClaims.mockResolvedValue({
      data: null,
      error: new AuthRetryableFetchError("timeout", 0),
    });
    await expect(updateSession(request())).resolves.toMatchObject({
      user: null,
      unavailable: true,
    });
  });

  it("reports a thrown error as unavailable instead of crashing", async () => {
    getClaims.mockRejectedValue(new Error("boom"));
    await expect(updateSession(request())).resolves.toMatchObject({
      user: null,
      unavailable: true,
    });
  });

  it("gives the Supabase client a fetch with a timeout signal", async () => {
    getClaims.mockResolvedValue({ data: null, error: null });
    await updateSession(request());
    const options = createServerClient.mock.calls[0]![2] as {
      global: { fetch: typeof fetch };
    };
    const realFetch = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(new Response("ok"));
    await options.global.fetch("http://supabase.test/x");
    const init = realFetch.mock.calls[0]![1] as RequestInit;
    expect(init.signal).toBeInstanceOf(AbortSignal);
    realFetch.mockRestore();
  });
});
