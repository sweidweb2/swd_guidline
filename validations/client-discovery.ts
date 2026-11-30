import { z } from "zod";

export const updateClientDiscoverySchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Name must be at least 2 characters")
    .max(120, "Name must be at most 120 characters"),
  description: z.string().max(50000, "Description is too long"),
});

export type UpdateClientDiscoveryInput = z.input<
  typeof updateClientDiscoverySchema
>;
export type UpdateClientDiscoveryValues = z.output<
  typeof updateClientDiscoverySchema
>;
