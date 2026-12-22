/** Limits — kept in sync with the freelance_projects table checks. */
export const FREELANCE_PROJECT_LIMITS = {
  clientNameMax: 120,
  clientNumberMax: 30,
  nicheMax: 60,
  nameMax: 120,
  descriptionMax: 500,
  notesMax: 5000,
  urlMax: 2048,
  /** Most rows the table can hold (row-limit trigger). */
  maxRows: 1000,
} as const;

/** Same values and order as the freelance_project_type enum. */
export const FREELANCE_PROJECT_TYPES = [
  "web",
  "mobile",
  "desktop",
  "web_mobile",
  "web_desktop",
  "desktop_mobile",
  "cross_platform",
  "api",
  "other",
] as const;

export type FreelanceProjectType = (typeof FREELANCE_PROJECT_TYPES)[number];

export const FREELANCE_PROJECT_TYPE_LABELS: Record<
  FreelanceProjectType,
  string
> = {
  web: "Web",
  mobile: "Mobile",
  desktop: "Desktop",
  web_mobile: "Web + mobile",
  web_desktop: "Web + desktop",
  desktop_mobile: "Desktop + mobile",
  cross_platform: "Web + desktop + mobile",
  api: "API / backend",
  other: "Other",
};

/** Same values and order as the freelance_project_status enum. */
export const FREELANCE_PROJECT_STATUSES = [
  "lead",
  "in_progress",
  "on_hold",
  "completed",
  "cancelled",
] as const;

export type FreelanceProjectStatus =
  (typeof FREELANCE_PROJECT_STATUSES)[number];

export const FREELANCE_PROJECT_STATUS_LABELS: Record<
  FreelanceProjectStatus,
  string
> = {
  lead: "Lead",
  in_progress: "In progress",
  on_hold: "On hold",
  completed: "Completed",
  cancelled: "Cancelled",
};
