/** Limits — kept in sync with the web_pricing_standards table checks. */
export const STANDARD_LIMITS = {
  nameMin: 2,
  nameMax: 120,
  /** Hours values: 0 – 10,000 with at most one decimal. */
  hoursMax: 10_000,
  noteMax: 1000,
  /** Levels in the tree (a root is level 1). */
  maxDepth: 5,
  /** Most standards in total. */
  maxStandards: 500,
} as const;

/** Platforms a standard can target (stored as the key). */
export const STANDARD_PLATFORMS = [
  { value: "web", label: "Web" },
  { value: "mobile", label: "Mobile" },
  { value: "desktop", label: "Desktop" },
  { value: "cross_platform", label: "Cross-platform" },
  { value: "backend", label: "Backend / API" },
  { value: "other", label: "Other" },
] as const;

export type StandardPlatform = (typeof STANDARD_PLATFORMS)[number]["value"];

export const STANDARD_PLATFORM_VALUES = STANDARD_PLATFORMS.map(
  (p) => p.value,
) as [StandardPlatform, ...StandardPlatform[]];

/** Badge colours per platform (tinted background + readable text). */
export const PLATFORM_BADGE_CLASSES: Record<StandardPlatform, string> = {
  web: "bg-sky-100 text-sky-800 ring-sky-200 dark:bg-sky-400/15 dark:text-sky-300 dark:ring-sky-400/25",
  mobile:
    "bg-violet-100 text-violet-800 ring-violet-200 dark:bg-violet-400/15 dark:text-violet-300 dark:ring-violet-400/25",
  desktop:
    "bg-amber-100 text-amber-900 ring-amber-200 dark:bg-amber-400/15 dark:text-amber-300 dark:ring-amber-400/25",
  cross_platform:
    "bg-emerald-100 text-emerald-800 ring-emerald-200 dark:bg-emerald-400/15 dark:text-emerald-300 dark:ring-emerald-400/25",
  backend:
    "bg-rose-100 text-rose-800 ring-rose-200 dark:bg-rose-400/15 dark:text-rose-300 dark:ring-rose-400/25",
  other:
    "bg-indigo-50 text-indigo-700 ring-indigo-200 dark:bg-indigo-400/10 dark:text-indigo-300 dark:ring-indigo-400/20",
};

export function platformBadgeClass(value: string | null): string {
  return (
    PLATFORM_BADGE_CLASSES[value as StandardPlatform] ??
    PLATFORM_BADGE_CLASSES.other
  );
}

export function platformLabel(value: string | null): string | null {
  if (!value) return null;
  return STANDARD_PLATFORMS.find((p) => p.value === value)?.label ?? value;
}

const hoursFormat = new Intl.NumberFormat("en-US", {
  maximumFractionDigits: 1,
});

/** "40 hours", "20 – 40 hours", or null when no estimate is set. */
export function formatHours(s: {
  hours: number | null;
  minHours: number | null;
  maxHours: number | null;
}): string | null {
  if (s.minHours !== null && s.maxHours !== null) {
    return `${hoursFormat.format(s.minHours)} – ${hoursFormat.format(s.maxHours)} hours`;
  }
  if (s.hours !== null) {
    return `${hoursFormat.format(s.hours)} ${s.hours === 1 ? "hour" : "hours"}`;
  }
  return null;
}
