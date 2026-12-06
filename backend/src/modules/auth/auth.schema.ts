import { z } from "zod";

const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .email("Invalid email address")
  .max(254);

export const registerSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, "Full name is required")
    .max(100),

  email: emailSchema,

  password: z
    .string()
    .min(15, "Password must contain at least 15 characters")
    .max(128),
});

export const loginSchema = z.object({
  email: emailSchema,

  password: z
    .string()
    .min(1, "Password is required")
    .max(128),
});

export type RegisterInput = z.infer<
  typeof registerSchema
>;

export type LoginInput = z.infer<
  typeof loginSchema
>;

export const refreshSchema = z.object({
  refreshToken: z
    .string()
    .length(128)
    .regex(/^[a-f0-9]+$/),
});

export type RefreshInput = z.infer<
  typeof refreshSchema
>;