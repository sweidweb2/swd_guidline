import { z } from "zod";

import { PHASE_LIMITS } from "@/constants/client-discovery";

const { nameMin, nameMax, descriptionMax, orderMin, orderMax } = PHASE_LIMITS;

/** Same schema for the phase form (zodResolver) and the server actions. */
export const phaseFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(nameMin, `Name must be at least ${nameMin} characters`)
    .max(nameMax, `Name must be at most ${nameMax} characters`),
  orderNumber: z
    .number({ error: "Enter an order number" })
    .int("Order must be a whole number")
    .min(orderMin, `Order must be between ${orderMin} and ${orderMax}`)
    .max(orderMax, `Order must be between ${orderMin} and ${orderMax}`),
  description: z
    .string()
    .max(
      descriptionMax,
      `Description is too long (max ${descriptionMax.toLocaleString("en-US")} characters of formatted text)`,
    ),
});

const phaseIdSchema = z.uuid("Invalid phase");

export const createPhaseSchema = phaseFormSchema;

export const updatePhaseSchema = phaseFormSchema.extend({ id: phaseIdSchema });

export const deletePhaseSchema = z.object({ id: phaseIdSchema });

export type PhaseFormInput = z.input<typeof phaseFormSchema>;
export type PhaseFormValues = z.output<typeof phaseFormSchema>;
export type UpdatePhaseInput = z.input<typeof updatePhaseSchema>;
export type DeletePhaseInput = z.input<typeof deletePhaseSchema>;
