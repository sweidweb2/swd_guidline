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
