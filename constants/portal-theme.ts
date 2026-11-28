export const PORTAL_THEMES = ["white", "half", "black"] as const;

export type PortalTheme = (typeof PORTAL_THEMES)[number];

export const PORTAL_THEME_STORAGE_KEY = "portal-theme";

export const DEFAULT_PORTAL_THEME: PortalTheme = "half";

export const PORTAL_THEME_LABELS: Record<PortalTheme, string> = {
  white: "White",
  half: "Half",
  black: "Black",
};

export function isPortalTheme(value: string | null): value is PortalTheme {
  return value === "white" || value === "half" || value === "black";
}
