"use client";

import type { ReactNode } from "react";

import { useSession } from "@/hooks/use-session";

/** Renders children only for portal admins (UI only; actions re-check). */
export function AdminOnly({ children }: { children: ReactNode }) {
  const session = useSession();
  return session?.isAdmin ? children : null;
}
