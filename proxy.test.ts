// @vitest-environment node
import { NextRequest, NextResponse } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const updateSession = vi.fn();
vi.mock("@/lib/supabase/middleware", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/supabase/middleware")>()),
  updateSession,
}));

const { proxy, config } = await import("@/proxy");

const request = (path: string) =>
  new NextRequest(new URL(path, "http://localhost:3000"));

type Who = "anonymous" | "member" | "admin" | "unavailable";

function session(who: Who) {
  const response = NextResponse.next();
  const cookiesToSet = [
    { name: "sb-refresh", value: "rotated", options: { path: "/" } },
  ];
  updateSession.mockResolvedValue({
    user: who === "anonymous" ? null : { id: "u1" },
    isAdmin: who === "admin",
    unavailable: who === "unavailable",
    response,
    cookiesToSet,
  });
  return response;
}

const PAGES = [
  "/",
  "/about",
  "/inspirations",
  "/portfolio",
  "/cv/abc",
  "/pricings/p1",
  "/projects/p1",
  "/researches",
  "/dashboard",
  "/dashboard/users",
];

beforeEach(() => vi.clearAllMocks());

describe("proxy: admin-only app", () => {
  it.each(
    PAGES.flatMap((p) => [[p, "anonymous"] as const, [p, "member"] as const]),
  )("redirects %s to /login for a %s visitor", async (path, who) => {
    session(who);
    const res = await proxy(request(path));
    expect(res.status).toBe(307);
    expect(new URL(res.headers.get("location")!).pathname).toBe("/login");
  });

  it.each(PAGES)("lets admins open %s", async (path) => {
    const response = session("admin");
    await expect(proxy(request(path))).resolves.toBe(response);
  });

  it.each(["anonymous", "member"] as const)(
    "answers API calls from a %s visitor with 401 JSON",
    async (who) => {
      session(who);
      const res = await proxy(request("/api/researches/search?q=x"));
      expect(res.status).toBe(401);
      expect(res.headers.get("location")).toBeNull();
      await expect(res.json()).resolves.toEqual({ error: "Unauthorized" });
    },
  );

  it.each(["anonymous", "member"] as const)(
    "lets a %s visitor open /login",
    async (who) => {
      const response = session(who);
      await expect(proxy(request("/login"))).resolves.toBe(response);
    },
  );

  it("sends admins from /login to /dashboard", async () => {
    session("admin");
    const res = await proxy(request("/login"));
    expect(new URL(res.headers.get("location")!).pathname).toBe("/dashboard");
  });

  it("carries refreshed session cookies onto redirects and 401s", async () => {
    session("anonymous");
    const page = await proxy(request("/dashboard"));
    expect(page.cookies.get("sb-refresh")?.value).toBe("rotated");
    const api = await proxy(request("/api/session"));
    expect(api.cookies.get("sb-refresh")?.value).toBe("rotated");
  });
});

describe("proxy: Supabase unavailable", () => {
  it("answers pages with 503 instead of redirecting to /login", async () => {
    session("unavailable");
    const res = await proxy(request("/dashboard"));
    expect(res.status).toBe(503);
    expect(res.headers.get("location")).toBeNull();
    expect(res.headers.get("cache-control")).toContain("no-store");
    expect(res.cookies.get("sb-refresh")?.value).toBe("rotated");
  });

  it("answers API calls with 503 JSON", async () => {
    session("unavailable");
    const res = await proxy(request("/api/session"));
    expect(res.status).toBe(503);
    await expect(res.json()).resolves.toEqual({
      error: "Service unavailable",
    });
  });

  it("still shows /login", async () => {
    const response = session("unavailable");
    await expect(proxy(request("/login"))).resolves.toBe(response);
  });
});

describe("proxy matcher", () => {
  const matcher = new RegExp(`^${config.matcher[0]}$`);

  it.each([
    "/",
    "/about",
    "/login",
    "/dashboard/users",
    "/researches/r1",
    "/api/session",
    "/api/backup/manifest",
    "/sitemap.xml",
    "/_next/data/x.json",
  ])("runs on %s", (path) => {
    expect(matcher.test(path)).toBe(true);
  });

  it.each([
    "/_next/static/chunks/main.js",
    "/_next/image",
    "/favicon.ico",
    "/icon.png",
    "/apple-icon.png",
    "/robots.txt",
    "/brand/logo.png",
    "/images/home/marble-coder.png",
  ])("skips static asset %s", (path) => {
    expect(matcher.test(path)).toBe(false);
  });
});
