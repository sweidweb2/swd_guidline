"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import {
  DEFAULT_VIEW_MODE,
  parseViewMode,
  VIEW_MODE_COOKIE,
  VIEW_MODE_COOKIE_MAX_AGE,
  type ViewMode,
} from "@/constants/view-mode";
import { useSession } from "@/hooks/use-session";

type ViewModeContextValue = {
  /** Signed-in admin (only admins have a mode to switch). */
  isAdmin: boolean;
  mode: ViewMode;
  /** False until the saved mode was read from its cookie (after hydration). */
  ready: boolean;
  setMode: (mode: ViewMode) => void;
};

const ViewModeContext = createContext<ViewModeContextValue>({
  isAdmin: false,
  mode: "preview",
  ready: true,
  setMode: () => {},
});

function readViewModeCookie(): ViewMode {
  const match = document.cookie.match(
    new RegExp(`(?:^|; )${VIEW_MODE_COOKIE}=([^;]*)`),
  );
  return parseViewMode(match?.[1]);
}

/**
 * Global Edit / Preview mode for admins. Resolved in the browser (admin role
 * via the shared /api/session request, mode from its cookie) so marketing
 * pages can stay statically rendered.
 *
 * The proxy only lets signed-in admins reach these pages, so the first paint
 * already assumes an admin (no toggle or editor popping in, no layout shift)
 * and /api/session only corrects it in the rare case it says otherwise.
 * Pages rendered per request pass their mode from the cookie to ModeSwitch,
 * which uses it until `ready`. Switching updates every page instantly and
 * saves the cookie.
 */
export function ViewModeProvider({ children }: { children: ReactNode }) {
  const session = useSession();
  const isAdmin = session === null ? true : session.isAdmin;
  // null until the cookie is read (it isn't readable during hydration).
  const [mode, setModeState] = useState<ViewMode | null>(null);

  useEffect(() => {
    // Sync from the cookie (an external store) after hydration.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setModeState(readViewModeCookie());
  }, []);

  const setMode = useCallback((next: ViewMode) => {
    setModeState(next);
    document.cookie = `${VIEW_MODE_COOKIE}=${next}; path=/; max-age=${VIEW_MODE_COOKIE_MAX_AGE}; samesite=lax`;
  }, []);

  const value = useMemo(
    () => ({
      isAdmin,
      mode: isAdmin ? (mode ?? DEFAULT_VIEW_MODE) : ("preview" as const),
      ready: mode !== null,
      setMode,
    }),
    [isAdmin, mode, setMode],
  );

  return (
    <ViewModeContext.Provider value={value}>
      {children}
    </ViewModeContext.Provider>
  );
}

export function useViewMode() {
  return useContext(ViewModeContext);
}
