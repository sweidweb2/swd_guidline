/** Admin view mode: "edit" shows forms and editors, "preview" the visitor view. */
export const VIEW_MODES = ["edit", "preview"] as const;
export type ViewMode = (typeof VIEW_MODES)[number];

export const DEFAULT_VIEW_MODE: ViewMode = "edit";
export const VIEW_MODE_COOKIE = "swd-view-mode";
/** One year, in seconds. */
export const VIEW_MODE_COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

export function parseViewMode(value: string | undefined | null): ViewMode {
  return value === "preview" ? "preview" : DEFAULT_VIEW_MODE;
}
