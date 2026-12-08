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
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
});

export type UpdateLocationInput = z.infer<
  typeof updateLocationSchema
>;

export type DonorSearchInput = z.infer<
  typeof donorSearchSchema
>;
