import { z } from "zod";
import { BloodGroup } from "../../generated/prisma/enums.js";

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

export const donorProfileSchema = z.object({
  bloodGroup: z.enum(BloodGroup),

  isAvailable: z.boolean().default(false),

  lastDonationAt: z
    .iso.date()
    .refine(
      (date) =>
        date <= new Date().toISOString().slice(0, 10),
      "Donation date cannot be in the future"
    )
    .nullable()
    .optional(),
});

export const availabilitySchema = z.object({
  isAvailable: z.boolean(),
});

export type ProfileInput = z.infer<
  typeof profileSchema
>;

export type DonorProfileInput = z.infer<
  typeof donorProfileSchema
>;

export type AvailabilityInput = z.infer<
  typeof availabilitySchema
>;
