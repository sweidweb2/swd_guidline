import { z } from "zod";

/** Sentinel value for the searchable category combobox “Other” option. */
export const OTHER_CATEGORY_VALUE = "__other__";

/** Locked link scheme shown as a fixed prefix in the create form. */
export const INSPIRATION_LINK_PREFIX = "https://";

/** Domain with a real TLD — e.g. example.com, sub.example.co.uk */
const HOSTNAME_RE =
  /^(?=.{1,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/i;

/** Shared with inspirational images (same category rules). */
export const categorySchema = z
  .string()
  .trim()
  .min(2, "Category must be at least 2 characters")
  .max(80, "Category must be at most 80 characters")
  .regex(
    /^[\p{L}\p{N}][\p{L}\p{N}\s&/'-]*$/u,
    "Use letters, numbers, spaces, or & / ' -",
  );

/** Strip scheme / spaces so the form field is domain (+ optional path) only. */
export function stripInspirationLinkPrefix(value: string) {
  return value
    .trim()
    .replace(/\s+/g, "")
    .replace(/^https?:\/\//i, "");
}

export function normalizeInspirationPath(value: string) {
  const hostPath = stripInspirationLinkPrefix(value);
  if (!hostPath) return "";
  return `${INSPIRATION_LINK_PREFIX}${hostPath}`;
}

function assertInspirationPath(value: string, ctx: z.RefinementCtx) {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    ctx.addIssue({
      code: "custom",
      message: "Enter a domain like example.com",
    });
    return;
  }

  if (url.protocol !== "https:") {
    ctx.addIssue({
      code: "custom",
      message: "Link must use https://",
    });
  }

  if (url.username || url.password) {
    ctx.addIssue({
      code: "custom",
      message: "Link cannot include a username or password",
    });
  }

  if (url.hostname === "localhost" || url.hostname.endsWith(".localhost")) {
    ctx.addIssue({
      code: "custom",
      message: "Use a public domain, not localhost",
    });
  }

  if (!HOSTNAME_RE.test(url.hostname)) {
    ctx.addIssue({
      code: "custom",
      message: "Use a domain with a TLD (e.g. example.com)",
    });
  }
}

const pathSchema = z
  .string()
  .trim()
  .min(1, "Domain is required")
  .max(2048, "Link is too long")
  .transform(normalizeInspirationPath)
  .superRefine(assertInspirationPath);

/** Modal form shape — categoryKey may be an existing category or “Other”. */
export const createInspirationFormSchema = z
  .object({
    path: pathSchema,
    categoryKey: z.string().min(1, "Pick a category"),
    customCategory: z.string().optional(),
  })
  .superRefine((value, ctx) => {
    if (value.categoryKey !== OTHER_CATEGORY_VALUE) return;

    const parsed = categorySchema.safeParse(value.customCategory ?? "");
    if (!parsed.success) {
      ctx.addIssue({
        code: "custom",
        path: ["customCategory"],
        message: parsed.error.issues[0]?.message ?? "Enter a custom category",
      });
    }
  });

/** Resolved payload for the server action. */
export const createInspirationSchema = z.object({
  path: pathSchema,
  category: categorySchema,
});

export type CreateInspirationFormInput = z.input<
  typeof createInspirationFormSchema
>;
export type CreateInspirationFormValues = z.output<
  typeof createInspirationFormSchema
>;
export type CreateInspirationInput = z.input<typeof createInspirationSchema>;
export type CreateInspirationPayload = z.output<typeof createInspirationSchema>;

export function resolveInspirationCategory(
  categoryKey: string,
  customCategory?: string,
) {
  if (categoryKey === OTHER_CATEGORY_VALUE) {
    return (customCategory ?? "").trim();
  }
  return categoryKey.trim();
}

/** Payload for toggling an inspiration's favorite (star) flag. */
export const setInspirationStarredSchema = z.object({
  id: z.uuid("Invalid inspiration"),
  starred: z.boolean(),
});

export type SetInspirationStarredInput = z.input<
  typeof setInspirationStarredSchema
>;
