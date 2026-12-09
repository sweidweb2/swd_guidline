import { z } from "zod";

const fullNameSchema = z
  .string()
  .trim()
  .min(2, "Name must be at least 2 characters")
  .max(80, "Name must be at most 80 characters");

const passwordSchema = z
  .string()
  .min(8, "Password must be at least 8 characters")
  .max(72, "Password must be at most 72 characters");

export const createUserSchema = z.object({
  fullName: fullNameSchema,
  email: z.email("Enter a valid email address"),
  password: passwordSchema,
});

export const updateUserSchema = z.object({
  id: z.uuid("Invalid user id"),
  fullName: fullNameSchema,
  email: z.email("Enter a valid email address"),
  /** Blank keeps the current password. */
  password: z
    .string()
    .max(72, "Password must be at most 72 characters")
    .refine(
      (value) => value === "" || value.length >= 8,
      "Password must be at least 8 characters",
    )
    .optional(),
});

export const deleteUserSchema = z.object({
  id: z.uuid("Invalid user id"),
});

export type CreateUserInput = z.infer<typeof createUserSchema>;
export type UpdateUserInput = z.infer<typeof updateUserSchema>;
export type DeleteUserInput = z.infer<typeof deleteUserSchema>;
