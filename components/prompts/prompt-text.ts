"use client";

import { useEffect, useState } from "react";

/**
 * Full prompt texts, loaded on demand (the list only has summaries) and kept
 * for the session. Keyed by id + updatedAt, so an edited prompt is fetched
 * again and an unchanged one never twice.
 */
const texts = new Map<string, string>();
const inFlight = new Map<string, Promise<string>>();

const keyOf = (id: string, updatedAt: string) => `${id}@${updatedAt}`;

/** Seeds the cache with a text the server already sent. */
export function rememberPromptText(
  id: string,
  updatedAt: string,
  text: string,
) {
  texts.set(keyOf(id, updatedAt), text);
}

export function cachedPromptText(id: string, updatedAt: string) {
  return texts.get(keyOf(id, updatedAt));
}

export function loadPromptText(id: string, updatedAt: string): Promise<string> {
  const key = keyOf(id, updatedAt);
  const cached = texts.get(key);
  if (cached !== undefined) return Promise.resolve(cached);
  const running = inFlight.get(key);
  if (running) return running;

  const request = fetch(`/api/prompts/${encodeURIComponent(id)}`, {
    cache: "no-store",
  })
    .then(async (res) => {
      const body = (await res.json().catch(() => ({}))) as {
        prompt?: string;
        error?: string;
      };
      if (!res.ok || typeof body.prompt !== "string") {
        throw new Error(body.error ?? "Could not load the prompt");
      }
      texts.set(key, body.prompt);
      return body.prompt;
    })
    .finally(() => inFlight.delete(key));
  inFlight.set(key, request);
  return request;
}

export type PromptTextState =
  | { status: "loading" }
  | { status: "ready"; text: string }
  | { status: "error"; message: string };

/** The full text of one prompt (cached, or loaded now). */
export function usePromptText(
  id: string | undefined,
  updatedAt: string | undefined,
): PromptTextState {
  const cached = id && updatedAt ? cachedPromptText(id, updatedAt) : undefined;
  const [loaded, setLoaded] = useState<{
    key: string;
    state: PromptTextState;
  } | null>(null);
  const key = id && updatedAt ? keyOf(id, updatedAt) : null;

  useEffect(() => {
    if (!id || !updatedAt || cached !== undefined) return;
    let live = true;
    const k = keyOf(id, updatedAt);
    loadPromptText(id, updatedAt).then(
      (text) => live && setLoaded({ key: k, state: { status: "ready", text } }),
      (error: unknown) =>
        live &&
        setLoaded({
          key: k,
          state: {
            status: "error",
            message:
              error instanceof Error
                ? error.message
                : "Could not load the prompt",
          },
        }),
    );
    return () => {
      live = false;
    };
  }, [id, updatedAt, cached]);

  if (cached !== undefined) return { status: "ready", text: cached };
  if (loaded && loaded.key === key) return loaded.state;
  return { status: "loading" };
}

/**
 * Copies text that may still need loading. Where the browser supports it,
 * the clipboard write starts in the click itself and waits for the text
 * (Safari needs that); otherwise the text is loaded first.
 */
export async function copyLoadedText(load: () => Promise<string>) {
  if (
    typeof ClipboardItem !== "undefined" &&
    typeof navigator.clipboard?.write === "function"
  ) {
    try {
      await navigator.clipboard.write([
        new ClipboardItem({
          "text/plain": load().then(
            (text) => new Blob([text], { type: "text/plain" }),
          ),
        }),
      ]);
      return;
    } catch {
      // Fall through to writeText (older engines reject promise items).
    }
  }
  await navigator.clipboard.writeText(await load());
}
