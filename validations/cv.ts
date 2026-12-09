import { z } from "zod";

import { CV_LIMITS, CV_SECTION_LIMITS } from "@/constants/cv";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_RE = /^\+?[0-9][0-9 ().-]{5,28}[0-9]$/;
const LINKEDIN_SLUG_RE = /^[A-Za-z0-9_%-]{3,100}$/;

/** Optional text: trimmed, "" or null → null. */
function optional<T extends z.ZodType<string | null, string>>(
  inner: (s: z.ZodString) => T,
) {
  return z
    .string()
    .nullish()
    .transform((v) => (v ?? "").trim())
    .pipe(z.union([z.literal("").transform(() => null), inner(z.string())]));
}

const linkedinUrl = z
  .string()
  .max(CV_LIMITS.linkedinUrlMax, "Link is too long")
  .transform((value, ctx) => {
    const rest = value.replace(/\s+/g, "").replace(/^https?:\/\//i, "");
    try {
      const url = new URL(`https://${rest}`);
      const host = url.hostname.toLowerCase();
      const [kind, slug, ...extra] = url.pathname.split("/").filter(Boolean);
      const ok =
        /^([a-z]{2,3}\.)?linkedin\.com$/.test(host) &&
        !url.username &&
        !url.password &&
        (kind === "in" || kind === "pub") &&
        slug !== undefined &&
        LINKEDIN_SLUG_RE.test(slug) &&
        extra.length === 0;
      if (ok) return `https://www.linkedin.com/${kind}/${slug}`;
    } catch {
      // fall through to the issue below
    }
    ctx.addIssue({
      code: "custom",
      message: "Use a LinkedIn profile link like linkedin.com/in/your-name",
    });
    return z.NEVER;
  });

/** Same schema for the CV form (zodResolver) and the server actions. */
export const cvFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(
      CV_LIMITS.nameMin,
      `Name must be at least ${CV_LIMITS.nameMin} characters`,
    )
    .max(
      CV_LIMITS.nameMax,
      `Name must be at most ${CV_LIMITS.nameMax} characters`,
    ),
  jobTitle: optional((s) =>
    s.max(
      CV_LIMITS.jobTitleMax,
      `Job title must be at most ${CV_LIMITS.jobTitleMax} characters`,
    ),
  ),
  address: optional((s) =>
    s.max(
      CV_LIMITS.addressMax,
      `Address must be at most ${CV_LIMITS.addressMax} characters`,
    ),
  ),
  email: optional((s) =>
    s
      .max(CV_LIMITS.emailMax, "Email is too long")
      .regex(EMAIL_RE, "Enter a valid email like you@example.com")
      .transform((v) => v.toLowerCase()),
  ),
  phone: optional((s) =>
    s
      .max(CV_LIMITS.phoneMax, "Phone number is too long")
      .regex(PHONE_RE, "Enter a phone number like +961 70 123 456"),
  ),
  linkedinUrl: optional(() => linkedinUrl),
});

export const cvSectionFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(
      CV_SECTION_LIMITS.nameMin,
      `Name must be at least ${CV_SECTION_LIMITS.nameMin} characters`,
    )
    .max(
      CV_SECTION_LIMITS.nameMax,
      `Name must be at most ${CV_SECTION_LIMITS.nameMax} characters`,
    ),
  body: z
    .string()
    .max(
      CV_SECTION_LIMITS.bodyMax,
      `Content is too long (max ${CV_SECTION_LIMITS.bodyMax.toLocaleString("en-US")} characters of formatted text)`,
    ),
});

/** New 1-based position of a section inside its CV. */
export const cvSectionPositionSchema = z
  .number()
  .int("Invalid position")
  .min(1, "Invalid position")
  .max(CV_SECTION_LIMITS.maxSections, "Invalid position");

export const cvIdSchema = z.uuid("Invalid CV");
export const cvSectionIdSchema = z.uuid("Invalid section");

export type CvFormInput = z.input<typeof cvFormSchema>;
export type CvFormValues = z.output<typeof cvFormSchema>;
export type CvSectionFormInput = z.input<typeof cvSectionFormSchema>;
export type CvSectionFormValues = z.output<typeof cvSectionFormSchema>;
