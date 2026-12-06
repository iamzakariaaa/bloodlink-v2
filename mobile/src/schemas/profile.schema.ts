import { z } from "zod";

export const profileSchema = z.object({
  phone: z
    .string()
    .trim()
    .regex(
      /^\+[1-9]\d{7,14}$/,
      "Enter a valid international phone number"
    ),

  city: z
    .string()
    .trim()
    .min(2, "City is required")
    .max(100),
});

export const donorSchema = z.object({
  bloodGroup: z.enum([
    "A_POSITIVE",
    "A_NEGATIVE",
    "B_POSITIVE",
    "B_NEGATIVE",
    "AB_POSITIVE",
    "AB_NEGATIVE",
    "O_POSITIVE",
    "O_NEGATIVE",
  ]),

  isAvailable: z.boolean(),

  lastDonationAt: z.union([
    z.literal(""),
    z.iso.date().refine(
      (date) =>
        date <= new Date().toISOString().slice(0, 10),
      "Donation date cannot be in the future"
    ),
  ]),
});

export type ProfileFormData = z.infer<
  typeof profileSchema
>;

export type DonorFormData = z.infer<
  typeof donorSchema
>;
