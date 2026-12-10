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

function session(user: { id: string } | null) {
  const response = NextResponse.next();
  const cookiesToSet = [
    { name: "sb-refresh", value: "rotated", options: { path: "/" } },
  ];
  updateSession.mockResolvedValue({ user, response, cookiesToSet });
  return response;
}

beforeEach(() => vi.clearAllMocks());

describe("proxy auth gating", () => {
  it.each(["/dashboard", "/dashboard/users"])(
    "redirects signed-out visitors from %s to /login",
    async (path) => {
      session(null);
      const res = await proxy(request(path));
      expect(res.status).toBe(307);
      expect(new URL(res.headers.get("location")!).pathname).toBe("/login");
    },
  );

  it("redirects signed-in users away from /login to /dashboard", async () => {
    session({ id: "u1" });
    const res = await proxy(request("/login"));
    expect(new URL(res.headers.get("location")!).pathname).toBe("/dashboard");
  });

  it("lets signed-in users through to the dashboard", async () => {
    const response = session({ id: "u1" });
    await expect(proxy(request("/dashboard/users"))).resolves.toBe(response);
  });

  it("lets signed-out visitors open /login", async () => {
    const response = session(null);
    await expect(proxy(request("/login"))).resolves.toBe(response);
  });

  it("carries refreshed session cookies onto redirects", async () => {
    session(null);
    const res = await proxy(request("/dashboard"));
    expect(res.cookies.get("sb-refresh")?.value).toBe("rotated");
  });
});

it("refreshes the session on content pages without forcing a login", async () => {
  const response = session(null);
  await expect(proxy(request("/portfolio"))).resolves.toBe(response);
  await expect(proxy(request("/cv/abc"))).resolves.toBe(response);
});

describe("proxy matcher", () => {
  it("skips static pages so they need no per-request Auth call", () => {
    const matcher = config.matcher.join(" ");
    for (const path of ["/", "/sections", "/inspirations", "/about"]) {
      expect(matcher).not.toContain(`"${path}/`);
      expect(config.matcher).not.toContain(`${path}/:path*`);
    }
  });

  it("covers every route that reads the session on the server", () => {
    for (const route of [
      "/dashboard",
      "/login",
      "/media",
      "/portfolio",
      "/pricings",
      "/standards",
    ]) {
      expect(config.matcher).toContain(`${route}/:path*`);
    }
  });
});
