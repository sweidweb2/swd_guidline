import { z } from "zod";

import {
  STANDARD_LIMITS,
  STANDARD_PLATFORM_VALUES,
} from "@/constants/standards";

/** Optional text: trimmed, "" or null → null. */
const optionalText = (max: number, label: string) =>
  z
    .string()
    .nullish()
    .transform((v) => (v ?? "").trim())
    .pipe(z.string().max(max, `${label} must be at most ${max} characters`))
    .transform((v) => v || null);

/** 0 – 10,000 with at most one decimal ("40", "2.5"). */
const HOURS_RE = /^\d{1,5}(\.\d)?$/;

/** Optional hours number from a form string or a number; "" → null. */
const hoursValue = (label: string) =>
  z
    .union([z.string(), z.number()])
    .nullish()
    .transform((v) => (v === null || v === undefined ? "" : String(v).trim()))
    .refine(
      (v) => v === "" || HOURS_RE.test(v),
      `${label}: enter a number like 40 or 2.5 (one decimal max)`,
    )
    .transform((v) => (v === "" ? null : Number(v)))
    .refine(
      (n) => n === null || n <= STANDARD_LIMITS.hoursMax,
      `${label} must be at most ${STANDARD_LIMITS.hoursMax.toLocaleString("en-US")}`,
    );

/** Same schema for the form (zodResolver) and the server actions. */
export const standardFormSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(
        STANDARD_LIMITS.nameMin,
        `Name must be at least ${STANDARD_LIMITS.nameMin} characters`,
      )
      .max(
        STANDARD_LIMITS.nameMax,
        `Name must be at most ${STANDARD_LIMITS.nameMax} characters`,
      ),
    /** "" in the form's select = no platform. */
    platform: z
      .string()
      .nullish()
      .transform((v) => v || null)
      .pipe(
        z
          .enum(STANDARD_PLATFORM_VALUES, {
            error: "Choose a platform from the list",
          })
          .nullable(),
      ),
    /** Off: a single `hours` value. On: `minHours` – `maxHours`. */
    isRange: z.boolean().default(false),
    hours: hoursValue("Hours"),
    minHours: hoursValue("Min hours"),
    maxHours: hoursValue("Max hours"),
    note: optionalText(STANDARD_LIMITS.noteMax, "Note"),
    /** "" in the form's select = no parent (top level). */
    parentId: z
      .string()
      .nullish()
      .transform((v) => v || null)
      .pipe(z.uuid("Invalid parent").nullable()),
  })
  .superRefine((v, ctx) => {
    if (v.isRange) {
      if (v.minHours === null) {
        ctx.addIssue({
          code: "custom",
          path: ["minHours"],
          message: "Enter the minimum hours",
        });
      }
      if (v.maxHours === null) {
        ctx.addIssue({
          code: "custom",
          path: ["maxHours"],
          message: "Enter the maximum hours",
        });
      }
      if (
        v.minHours !== null &&
        v.maxHours !== null &&
        v.minHours >= v.maxHours
      ) {
        ctx.addIssue({
          code: "custom",
          path: ["maxHours"],
          message: "Max hours must be more than min hours",
        });
      }
    } else if (v.hours !== null && v.hours <= 0) {
      ctx.addIssue({
        code: "custom",
        path: ["hours"],
        message: "Hours must be more than 0",
      });
    }
  })
  // Keep only the values of the chosen mode.
  .transform((v) => ({
    ...v,
    hours: v.isRange ? null : v.hours,
    minHours: v.isRange ? v.minHours : null,
    maxHours: v.isRange ? v.maxHours : null,
  }));

export const standardIdSchema = z.uuid("Invalid standard");

export type StandardFormInput = z.input<typeof standardFormSchema>;
export type StandardFormValues = z.output<typeof standardFormSchema>;
