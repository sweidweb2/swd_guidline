"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import {
  VIEW_MODE_COOKIE,
  VIEW_MODE_COOKIE_MAX_AGE,
  type ViewMode,
} from "@/constants/view-mode";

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

/**
 * Global Edit / Preview mode for admins. Initial value comes from the
 * cookie (read on the server, so the first paint is right); switching
 * updates every page instantly and saves the cookie for next time.
 */
export function ViewModeProvider({
  isAdmin,
  initialMode,
  children,
}: {
  isAdmin: boolean;
  initialMode: ViewMode;
  children: ReactNode;
}) {
  const [mode, setModeState] = useState<ViewMode>(initialMode);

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
