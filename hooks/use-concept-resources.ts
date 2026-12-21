"use client";

import { useCallback, useEffect, useSyncExternalStore } from "react";

import type { ConceptResources } from "@/types/concept";

type Entry =
  | { status: "loading" }
  | { status: "ready"; data: ConceptResources }
  | { status: "error"; message: string };

/**
 * Loaded concepts, keyed by id + version (updatedAt), so an edit saved
 * anywhere is never served from here. Small and in memory: opening the
 * same concept again is instant.
 */
const entries = new Map<string, Entry>();
const listeners = new Set<() => void>();
const MAX_ENTRIES = 60;

const keyOf = (id: string, version: string) => `${id}@${version}`;

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function remember(key: string, entry: Entry) {
  entries.delete(key);
  entries.set(key, entry);
  // Drop the oldest entries past the cap (a Map keeps insertion order).
  while (entries.size > MAX_ENTRIES) {
    const oldest = entries.keys().next().value;
    if (oldest === undefined) break;
    entries.delete(oldest);
  }
  listeners.forEach((listener) => listener());
}

async function request(id: string): Promise<ConceptResources> {
  const res = await fetch(`/api/concepts/${encodeURIComponent(id)}`, {
    cache: "no-store",
  });
  const body: unknown = await res.json().catch(() => null);
  if (!res.ok) {
    const message =
      body && typeof body === "object" && "error" in body
        ? String((body as { error: unknown }).error)
        : "Could not load the concept";
    throw new Error(message);
  }
  return body as ConceptResources;
}

/** Starts loading a concept once per version (a failed load is retried). */
function load(id: string, version: string) {
  const key = keyOf(id, version);
  const status = entries.get(key)?.status;
  if (status === "loading" || status === "ready") return;

  remember(key, { status: "loading" });
  request(id).then(
    (data) => remember(key, { status: "ready", data }),
    (error: unknown) =>
      remember(key, {
        status: "error",
        message:
          error instanceof Error && error.message
            ? error.message
            : "Could not load the concept",
      }),
  );
}

/** Warm the cache, e.g. when a concept title is hovered or focused. */
export function preloadConceptResources(id: string, version: string) {
  load(id, version);
}

export type ConceptResourcesState =
  | { status: "loading" }
  | { status: "ready"; data: ConceptResources }
  | { status: "error"; message: string; retry: () => void };

const LOADING: ConceptResourcesState = { status: "loading" };

/** A concept's name, resources and version, loaded on demand and cached. */
export function useConceptResources(
  id: string,
  version: string,
): ConceptResourcesState {
  const key = keyOf(id, version);
  const entry = useSyncExternalStore(
    subscribe,
    () => entries.get(key),
    () => undefined,
  );

  useEffect(() => {
    load(id, version);
  }, [id, version]);

  const retry = useCallback(() => load(id, version), [id, version]);

  if (entry?.status === "ready") return { status: "ready", data: entry.data };
  if (entry?.status === "error") {
    return { status: "error", message: entry.message, retry };
  }
  return LOADING;
}
