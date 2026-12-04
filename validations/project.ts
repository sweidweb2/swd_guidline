import { z } from "zod";

import { PROJECT_IMAGE_PATH_RE, PROJECT_LIMITS } from "@/constants/projects";

/** Domain with a real TLD — e.g. example.com, sub.example.co.uk */
const HOSTNAME_RE =
  /^(?=.{1,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/i;
const GITHUB_OWNER_RE = /^[A-Za-z0-9-]{1,39}$/;
const GITHUB_REPO_RE = /^[A-Za-z0-9._-]{1,100}$/;

/** Trims, drops the scheme and prefixes https:// ("" stays ""). */
export function normalizeHttpsUrl(value: string) {
  const rest = value
    .trim()
    .replace(/\s+/g, "")
    .replace(/^https?:\/\//i, "");
  return rest ? `https://${rest}` : "";
}

function parseUrl(value: string, ctx: z.RefinementCtx, example: string) {
  try {
    const url = new URL(value);
    if (url.username || url.password) {
      ctx.addIssue({
        code: "custom",
        message: "Link cannot include a username or password",
      });
      return null;
    }
    return url;
  } catch {
    ctx.addIssue({ code: "custom", message: `Enter a link like ${example}` });
    return null;
  }
}

/** Optional text: trimmed, "" → null. */
const optionalText = (max: number, label: string) =>
  z
    .string()
    .trim()
    .max(max, `${label} must be at most ${max} characters`)
    .transform((v) => v || null);

const websiteUrlSchema = z
  .string()
  .max(PROJECT_LIMITS.websiteUrlMax, "Link is too long")
  .transform(normalizeHttpsUrl)
  .transform((value, ctx) => {
    if (!value) return null;
    const url = parseUrl(value, ctx, "example.com");
    if (!url) return z.NEVER;
    const host = url.hostname.toLowerCase();
    if (host === "localhost" || host.endsWith(".localhost")) {
      ctx.addIssue({
        code: "custom",
        message: "Use a public domain, not localhost",
      });
      return z.NEVER;
    }
    if (!HOSTNAME_RE.test(host)) {
      ctx.addIssue({
        code: "custom",
        message: "Use a domain with a TLD (e.g. example.com)",
      });
      return z.NEVER;
    }
    return url.toString();
  });

const githubUrlSchema = z
  .string()
  .max(PROJECT_LIMITS.githubUrlMax, "Link is too long")
  .transform(normalizeHttpsUrl)
  .transform((value, ctx) => {
    if (!value) return null;
    const url = parseUrl(value, ctx, "github.com/you/repo");
    if (!url) return z.NEVER;
    const host = url.hostname.toLowerCase().replace(/^www\./, "");
    const [owner, repo, ...extra] = url.pathname.split("/").filter(Boolean);
    const valid =
      host === "github.com" &&
      !url.search &&
      !url.hash &&
      extra.length === 0 &&
      owner !== undefined &&
      GITHUB_OWNER_RE.test(owner) &&
      (repo === undefined || GITHUB_REPO_RE.test(repo));
    if (!valid) {
      ctx.addIssue({
        code: "custom",
        message: "Use a GitHub link like github.com/you/repo",
      });
      return z.NEVER;
    }
    return `https://github.com/${owner}${repo ? `/${repo}` : ""}`;
  });

/** Accepts null too (an already-parsed value), treated as "". */
const nullable = <T extends z.ZodType<unknown, string>>(schema: T) =>
  z
    .string()
    .nullish()
    .transform((v) => v ?? "")
    .pipe(schema);

/** Text fields of the create / edit form. */
export const projectFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(
      PROJECT_LIMITS.nameMin,
      `Name must be at least ${PROJECT_LIMITS.nameMin} characters`,
    )
    .max(
      PROJECT_LIMITS.nameMax,
      `Name must be at most ${PROJECT_LIMITS.nameMax} characters`,
    ),
  description: nullable(
    optionalText(PROJECT_LIMITS.descriptionMax, "Description"),
  ),
  githubUrl: nullable(githubUrlSchema),
  websiteUrl: nullable(websiteUrlSchema),
  order: z.coerce
    .number<string | number>({ error: "Enter a display order" })
    .int("Display order must be a whole number")
    .min(1, "Display order starts at 1")
    .max(
      PROJECT_LIMITS.maxProjects,
      `Display order must be at most ${PROJECT_LIMITS.maxProjects}`,
    ),
});

/** Server action payload: form fields plus the uploaded image's path. */
export const projectSchema = projectFormSchema.extend({
  imagePath: z
    .string()
    .regex(PROJECT_IMAGE_PATH_RE, "Invalid image")
    .nullable(),
});

export const projectIdSchema = z.uuid("Invalid project");

export type ProjectFormInput = z.input<typeof projectFormSchema>;
export type ProjectFormValues = z.output<typeof projectFormSchema>;
export type ProjectInput = z.input<typeof projectSchema>;
