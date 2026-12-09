import { act, useEffect } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { SessionInfo } from "@/types/session";

type UseSession = typeof import("@/hooks/use-session").useSession;
type Options = Parameters<UseSession>[0];

(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

const ADMIN: SessionInfo = { authenticated: true, isAdmin: true };
const ANON: SessionInfo = { authenticated: false, isAdmin: false };

let useSession: UseSession;
let container: HTMLDivElement;
let root: Root;
const fetchMock = vi.fn();

function jsonResponse(body: SessionInfo, ok = true) {
  return { ok, json: async () => body } as Response;
}

/** Renders consumers and records the latest value each one saw. */
async function render(optionsList: Options[]) {
  const seen: (SessionInfo | null)[] = optionsList.map(() => null);
  function Probe({ index, options }: { index: number; options: Options }) {
    const value = useSession(options);
    useEffect(() => {
      seen[index] = value;
    });
    return null;
  }
  await act(async () => {
    root.render(
      optionsList.map((options, index) => (
        <Probe key={index} index={index} options={options} />
      )),
    );
  });
  return seen;
}

beforeEach(async () => {
  vi.resetModules(); // fresh module-level session cache per test
  ({ useSession } = await import("@/hooks/use-session"));
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
  container = document.createElement("div");
  root = createRoot(container);
});

afterEach(() => {
  act(() => root.unmount());
  vi.unstubAllGlobals();
});

describe("useSession", () => {
  it("makes one /api/session request shared by every consumer", async () => {
    fetchMock.mockResolvedValue(jsonResponse(ADMIN));
    const seen = await render([{ fresh: true }, {}, {}]);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledWith("/api/session", {
      cache: "no-store",
    });
    expect(seen).toEqual([ADMIN, ADMIN, ADMIN]);
  });

  it("refetches on a fresh mount (e.g. after logout) instead of reusing stale state", async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse(ADMIN));
    await render([{ fresh: true }]);
    act(() => root.unmount());

    root = createRoot(container);
    fetchMock.mockResolvedValueOnce(jsonResponse(ANON));
    const seen = await render([{ fresh: true }]);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(seen).toEqual([ANON]);
  });

  it("skips the request entirely for known-anonymous pages (/login)", async () => {
    const seen = await render([{ fresh: true, skip: true }]);
    expect(fetchMock).not.toHaveBeenCalled();
    expect(seen).toEqual([null]);
  });

  it.each([
    ["a non-OK response", () => Promise.resolve(jsonResponse(ADMIN, false))],
    ["a network error", () => Promise.reject(new Error("offline"))],
  ])("treats %s as anonymous", async (_label, impl) => {
    fetchMock.mockImplementation(impl);
    const seen = await render([{ fresh: true }]);
    expect(seen).toEqual([ANON]);
  });
});
