/** Limits — kept in sync with the web_pricing_standards table checks. */
export const STANDARD_LIMITS = {
  nameMin: 2,
  nameMax: 120,
  hoursRangeMax: 80,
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
