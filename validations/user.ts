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

export const updateUserSchema = z
  .object({
    id: z.uuid("Invalid user id"),
    fullName: fullNameSchema,
    email: z.email("Enter a valid email address"),
    password: z
      .string()
      .max(72, "Password must be at most 72 characters")
      .optional()
      .or(z.literal("")),
  })
  .superRefine((value, ctx) => {
    if (
      value.password &&
      value.password.length > 0 &&
      value.password.length < 8
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["password"],
        message: "Password must be at least 8 characters",
      });
    }
  });

export const deleteUserSchema = z.object({
  id: z.uuid("Invalid user id"),
});

export type CreateUserInput = z.infer<typeof createUserSchema>;
export type UpdateUserInput = z.infer<typeof updateUserSchema>;
export type DeleteUserInput = z.infer<typeof deleteUserSchema>;
