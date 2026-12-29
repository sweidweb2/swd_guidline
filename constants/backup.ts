import type { Database } from "@/types/database";

/**
 * Login rate-limit counters are short-lived, service_role-only state, not
 * content, so they are deliberately left out of backups.
 */
type PublicTable = Exclude<
  keyof Database["public"]["Tables"],
  "auth_rate_limits"
>;

/**
 * Every public table, in export order. `satisfies` makes the build fail
 * when a new table is added to the database types but not listed here.
 */
const PUBLIC_TABLE_ORDER = {
  profiles: 1,
  inspirations: 2,
  client_discovery: 3,
  client_discovery_phases: 4,
  scope_definition: 5,
  scope_definition_docs: 6,
  pricing: 7,
  projects: 8,
  cvs: 9,
  cv_sections: 10,
  pricings: 11,
  pricing_project_files: 12,
  web_pricing_standards: 13,
  illustrations: 14,
  inspiration_images: 15,
  documents_resources: 21,
  prompts: 16,
  researches: 17,
  startup_investors: 18,
  concepts: 19,
  freelance_projects: 20,
  resource_concepts: 22,
  research_documents: 23,
} as const satisfies Record<PublicTable, number>;

export const BACKUP_PUBLIC_TABLES = (
  Object.keys(PUBLIC_TABLE_ORDER) as PublicTable[]
).sort((a, b) => PUBLIC_TABLE_ORDER[a] - PUBLIC_TABLE_ORDER[b]);

/** Supabase Auth users (auth.users), read through the Auth admin API. */
export const AUTH_USERS_SOURCE = "auth.users";

export const BACKUP_SOURCES = [
  ...BACKUP_PUBLIC_TABLES.map((t) => `public.${t}` as const),
  AUTH_USERS_SOURCE,
] as const;

export type BackupSource = (typeof BACKUP_SOURCES)[number];

/**
 * Rows per request, kept under ~4 MB per response. The largest rows are
 * illustrations (SVG up to 200,000 characters), so 10 rows is about 2 MB.
 */
export const BACKUP_PAGE_SIZE = 10;

export const BACKUP_FORMATS = [
  {
    value: "xlsx",
    label: "Excel (.xlsx)",
    description: "One sheet per table",
  },
  {
    value: "json",
    label: "JSON (.json)",
    description: "All tables in one file",
  },
  { value: "sql", label: "SQL (.sql)", description: "INSERT statements" },
  {
    value: "images",
    label: "Files (.zip)",
    description:
      "Every stored file: project & media images, media documents, pricing covers & files, research covers & documents",
  },
] as const;

export type BackupFormat = (typeof BACKUP_FORMATS)[number]["value"];
