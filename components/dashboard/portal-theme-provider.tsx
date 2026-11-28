"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useSyncExternalStore,
  type ReactNode,
} from "react";

import {
  DEFAULT_PORTAL_THEME,
  isPortalTheme,
  PORTAL_THEME_STORAGE_KEY,
  type PortalTheme,
} from "@/constants/portal-theme";

const PORTAL_THEME_EVENT = "portal-theme-change";

type PortalThemeContextValue = {
  theme: PortalTheme;
  setTheme: (theme: PortalTheme) => void;
  mounted: boolean;
};

const PortalThemeContext = createContext<PortalThemeContextValue | null>(null);

function subscribe(onStoreChange: () => void) {
  if (typeof window === "undefined") {
    return () => {};
  }
  const handler = () => onStoreChange();
  window.addEventListener("storage", handler);
  window.addEventListener(PORTAL_THEME_EVENT, handler);
  return () => {
    window.removeEventListener("storage", handler);
    window.removeEventListener(PORTAL_THEME_EVENT, handler);
  };
}

function getThemeSnapshot(): PortalTheme {
  const stored = window.localStorage.getItem(PORTAL_THEME_STORAGE_KEY);
  return isPortalTheme(stored) ? stored : DEFAULT_PORTAL_THEME;
}

function getThemeServerSnapshot(): PortalTheme {
  return DEFAULT_PORTAL_THEME;
}

function subscribeMounted() {
  return () => {};
}

function getMountedSnapshot() {
  return true;
}

function getMountedServerSnapshot() {
  return false;
}

export function PortalThemeProvider({ children }: { children: ReactNode }) {
  const theme = useSyncExternalStore(
    subscribe,
    getThemeSnapshot,
    getThemeServerSnapshot,
  );
  const mounted = useSyncExternalStore(
    subscribeMounted,
    getMountedSnapshot,
    getMountedServerSnapshot,
  );

  const setTheme = useCallback((next: PortalTheme) => {
    window.localStorage.setItem(PORTAL_THEME_STORAGE_KEY, next);
    window.dispatchEvent(new Event(PORTAL_THEME_EVENT));
  }, []);

  const value = useMemo(
    () => ({ theme, setTheme, mounted }),
    [theme, setTheme, mounted],
  );

  return (
    <PortalThemeContext.Provider value={value}>
      {children}
    </PortalThemeContext.Provider>
  );
}

export function usePortalTheme() {
  const context = useContext(PortalThemeContext);
  if (!context) {
    throw new Error("usePortalTheme must be used within PortalThemeProvider");
  }
  return context;
}
