import { ROUTES } from "@/constants/routes";

/** Limits — kept in sync with the startup_investors table checks. */
export const STARTUP_INVESTOR_LIMITS = {
  nameMax: 120,
  urlMax: 2048,
  platformMax: 60,
  goalMax: 300,
  noteMax: 2000,
  /** Most rows the table can hold (row-limit trigger). */
  maxRows: 2000,
} as const;

export const STARTUP_INVESTORS_PAGE_SIZE = 20;
export const CRM_SEARCH_MAX = 100;

/** Suggestions for the referral platform field (free text is allowed). */
export const REFERRAL_PLATFORM_SUGGESTIONS = [
  "LinkedIn",
  "X (Twitter)",
  "AngelList",
  "Crunchbase",
  "Email",
  "Event",
  "Friend",
] as const;

/** The CRM databases, shown as cards on /dashboard/crm. */
export const CRM_DATABASES = [
  {
    slug: "startup-investors",
    title: "Startup investors",
    description: "Investors to reach: websites, referrals, goals and notes.",
    href: ROUTES.crmStartupInvestors,
  },
] as const;
