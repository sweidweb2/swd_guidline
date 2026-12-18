import { z } from "zod";

import { CRM_SEARCH_MAX, STARTUP_INVESTOR_LIMITS as L } from "@/constants/crm";

/**
 * Optional URL: empty → null; "acme.com" → "https://acme.com". Only http(s)
 * with a dotted host is accepted (same rule as the database check).
 */
function optionalUrl(label: string) {
  return z
    .string()
    .trim()
    .max(L.urlMax, `${label} is too long`)
    .transform((v) =>
      v && !/^[a-z][a-z\d+.-]*:/i.test(v) ? `https://${v}` : v,
    )
    .refine((v) => {
      if (!v) return true;
      try {
        const url = new URL(v);
        return (
          (url.protocol === "http:" || url.protocol === "https:") &&
          url.hostname.includes(".") &&
          !/\s/.test(v)
        );
      } catch {
        return false;
      }
    }, `Enter a valid ${label.toLowerCase()} (https://…)`)
    .transform((v) => v || null);
}

function optionalText(label: string, max: number) {
  return z
    .string()
    .trim()
    .max(max, `${label} must be at most ${max} characters`)
    .transform((v) => v || null);
}

/** Same schema for the inline row, the edit dialog and the server actions. */
export const startupInvestorSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Enter a name")
    .max(L.nameMax, `Name must be at most ${L.nameMax} characters`),
  website: optionalUrl("Website"),
  referralLink: optionalUrl("Referral link"),
  referralPlatform: optionalText("Platform", L.platformMax),
  goal: optionalText("Goal", L.goalMax),
  note: optionalText("Note", L.noteMax),
});

export type StartupInvestorInput = z.input<typeof startupInvestorSchema>;
export type StartupInvestorValues = z.output<typeof startupInvestorSchema>;

export const startupInvestorIdSchema = z.uuid("Invalid row");

/** ?q=&platform=&page= on the list page (bad values fall back safely). */
export const startupInvestorFiltersSchema = z.object({
  q: z.string().trim().max(CRM_SEARCH_MAX).catch("").default(""),
  platform: z.string().trim().max(L.platformMax).catch("").default(""),
  page: z.coerce.number().int().min(1).max(10_000).catch(1).default(1),
});

export type StartupInvestorFilters = z.output<
  typeof startupInvestorFiltersSchema
>;
