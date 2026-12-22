import { z } from "zod";

import {
  FREELANCE_PROJECT_LIMITS as L,
  FREELANCE_PROJECT_STATUSES,
  FREELANCE_PROJECT_TYPES,
} from "@/constants/freelance-projects";

/** One line of text: inner whitespace collapsed, trimmed. */
function line(label: string, max: number) {
  return z
    .string()
    .transform((v) => v.replace(/\s+/g, " ").trim())
    .pipe(
      z
        .string()
        .min(1, `Enter the ${label.toLowerCase()}`)
        .max(max, `${label} must be at most ${max} characters`),
    );
}

/** Optional one line: empty → null. */
function optionalLine(label: string, max: number) {
  return z
    .string()
    .transform((v) => v.replace(/\s+/g, " ").trim())
    .pipe(z.string().max(max, `${label} must be at most ${max} characters`))
    .transform((v) => v || null);
}

/** Optional multi-line text: trimmed, empty → null. */
function optionalText(label: string, max: number) {
  return z
    .string()
    .trim()
    .max(max, `${label} must be at most ${max} characters`)
    .transform((v) => v || null);
}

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

/** Phone-like: digits with optional +, spaces, dashes, dots, brackets. */
const CLIENT_NUMBER_RE = /^\+?[0-9][0-9 ()./-]{4,28}[0-9]$/;

const clientNumber = z
  .string()
  .transform((v) => v.replace(/\s+/g, " ").trim())
  .pipe(
    z
      .string()
      .max(L.clientNumberMax, "Client number is too long")
      .refine(
        (v) => !v || CLIENT_NUMBER_RE.test(v),
        "Enter a valid phone number (e.g. +961 70 123 456)",
      ),
  )
  .transform((v) => v || null);

/** A calendar date (YYYY-MM-DD) in a sane range. */
const date = z.iso
  .date("Enter a valid date")
  .refine(
    (v) => v >= "2000-01-01" && v <= "2100-12-31",
    "Pick a date between 2000 and 2100",
  );

const optionalDate = z
  .union([z.literal(""), date])
  .transform((v) => (v === "" ? null : v));

/** Same schema for the form (zodResolver) and the server actions. */
export const freelanceProjectSchema = z
  .object({
    clientName: line("Client name", L.clientNameMax),
    clientNumber,
    niche: optionalLine("Niche", L.nicheMax),
    name: line("Project name", L.nameMax),
    description: optionalText("Description", L.descriptionMax),
    type: z.enum(FREELANCE_PROJECT_TYPES, { error: "Pick a type" }),
    status: z.enum(FREELANCE_PROJECT_STATUSES, { error: "Pick a status" }),
    startDate: z.union([z.literal(""), date]).refine((v) => v !== "", {
      message: "Pick a start date",
    }),
    deadline: optionalDate,
    completedAt: optionalDate,
    repoUrl: optionalUrl("Repository URL"),
    liveUrl: optionalUrl("Live URL"),
    notes: optionalText("Notes", L.notesMax),
  })
  .superRefine((v, ctx) => {
    if (!v.startDate) return;
    if (v.deadline && v.deadline < v.startDate) {
      ctx.addIssue({
        code: "custom",
        path: ["deadline"],
        message: "The deadline can't be before the start date",
      });
    }
    if (v.status === "completed") {
      if (!v.completedAt) {
        ctx.addIssue({
          code: "custom",
          path: ["completedAt"],
          message: "Pick the date it was completed",
        });
      } else if (v.completedAt < v.startDate) {
        ctx.addIssue({
          code: "custom",
          path: ["completedAt"],
          message: "The completion date can't be before the start date",
        });
      }
    }
  })
  // Only completed projects keep a finish date (database rule).
  .transform((v) => ({
    ...v,
    completedAt: v.status === "completed" ? v.completedAt : null,
  }));

export const freelanceProjectIdSchema = z.uuid("Invalid project");

export type FreelanceProjectInput = z.input<typeof freelanceProjectSchema>;
export type FreelanceProjectValues = z.output<typeof freelanceProjectSchema>;
