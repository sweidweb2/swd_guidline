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
  setMode: (mode: ViewMode) => void;
};

const ViewModeContext = createContext<ViewModeContextValue>({
  isAdmin: false,
  mode: "preview",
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
 * pages stay statically rendered. Visitors and the first paint get
 * "preview"; admins switch to their saved mode once the session is known.
 * Switching updates every page instantly and saves the cookie.
 */
export function ViewModeProvider({ children }: { children: ReactNode }) {
  const isAdmin = useSession()?.isAdmin === true;
  const [mode, setModeState] = useState<ViewMode>(DEFAULT_VIEW_MODE);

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
    () => ({ isAdmin, mode: isAdmin ? mode : ("preview" as const), setMode }),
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
