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
  mode: ViewMode;
  setMode: (mode: ViewMode) => void;
};

/** null outside a ViewModeProvider (e.g. the 404 page): no mode to switch. */
const ViewModeContext = createContext<ViewModeContextValue | null>(null);

/**
 * Global Edit / Preview mode (the app is admin-only, so every viewer has
 * one). `initialMode` comes from the saved cookie, read on the server by the
 * layout, so the first paint is already the right view. Switching updates
 * every page instantly and saves the cookie.
 */
export function ViewModeProvider({
  initialMode,
  children,
}: {
  initialMode: ViewMode;
  children: ReactNode;
}) {
  const [mode, setModeState] = useState<ViewMode>(initialMode);

  const setMode = useCallback((next: ViewMode) => {
    setModeState(next);
    document.cookie = `${VIEW_MODE_COOKIE}=${next}; path=/; max-age=${VIEW_MODE_COOKIE_MAX_AGE}; samesite=lax`;
  }, []);

  const value = useMemo(() => ({ mode, setMode }), [mode, setMode]);

  return (
    <ViewModeContext.Provider value={value}>
      {children}
    </ViewModeContext.Provider>
  );
}

export function useViewMode() {
  return useContext(ViewModeContext);
}
