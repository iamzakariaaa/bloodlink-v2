import { z } from "zod";

import {
  BloodGroup,
} from "../../generated/prisma/enums.js";

export const donorSearchSchema = z.object({
  bloodGroup: z.enum(BloodGroup),

  city: z
    .string()
    .trim()
    .min(2)
    .max(100)
    .optional(),

  limit: z.coerce
    .number()
    .int()
    .min(1)
    .max(50)
    .default(20),
  
});

export const updateLocationSchema = z.strictObject({
  latitude: z
    .number()
    .min(-90)
    .max(90),
  longitude: z
    .number()
    .min(-180)
    .max(180),
});

const numericQuerySchema = z.string()
  .trim()
  .min(1)
  .pipe(z.coerce.number<string>());

export const nearbyDonorSearchSchema = z.strictObject({
  bloodGroup: z.enum(BloodGroup),

  latitude: numericQuerySchema
    .pipe(z.number().min(-90).max(90)),

  longitude: numericQuerySchema
    .pipe(z.number().min(-180).max(180)),

  radiusKm: numericQuerySchema
    .pipe(z.number().min(1).max(100))
    .default(10),

  limit: numericQuerySchema
    .pipe(z.number().int().min(1).max(50))
    .default(20),
});

export type DonorSearchInput = z.infer<
  typeof donorSearchSchema
>;

export type UpdateLocationInput = z.infer<
  typeof updateLocationSchema
>;

export type NearbyDonorSearchInput = z.infer<
  typeof nearbyDonorSearchSchema
>;


