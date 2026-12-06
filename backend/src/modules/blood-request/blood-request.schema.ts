import { z } from "zod";

import {
  BloodGroup,
  RequestUrgency,
} from "../../generated/prisma/enums.js";

export const createRequestSchema = z.object({
  patientName: z
    .string()
    .trim()
    .min(2, "Patient name or alias is required")
    .max(100),

  bloodGroup: z.enum(BloodGroup),

  unitsNeeded: z
    .number()
    .int()
    .min(1)
    .max(20),

  hospital: z
    .string()
    .trim()
    .min(2, "Hospital name is required")
    .max(150),

  city: z
    .string()
    .trim()
    .min(2, "City is required")
    .max(100),

  description: z
    .string()
    .trim()
    .max(1000)
    .nullable()
    .optional(),

  urgency: z.enum(RequestUrgency),

  neededBy: z
    .iso.datetime({ offset: true })
    .refine(
      (value) => new Date(value).getTime() > Date.now(),
      "Deadline must be in the future"
    ),
});

export const updateRequestSchema =
  createRequestSchema.partial().refine(
    (data) => Object.keys(data).length > 0,
    "Provide at least one field to update"
  );

export const requestIdSchema = z.uuid();

export const requestStatusSchema = z.object({
  status: z.enum(["FULFILLED", "CANCELLED"]),
});

export const requestQuerySchema = z.object({
  bloodGroup: z.enum(BloodGroup).optional(),

  urgency: z.enum(RequestUrgency).optional(),

  city: z.string().trim().min(2).max(100).optional(),

  page: z.coerce.number().int().min(1).default(1),

  limit: z.coerce
    .number()
    .int()
    .min(1)
    .max(50)
    .default(20),
});

export type CreateRequestInput = z.infer<
  typeof createRequestSchema
>;

export type UpdateRequestInput = z.infer<
  typeof updateRequestSchema
>;

export type RequestQuery = z.infer<
  typeof requestQuerySchema
>;

export type RequestStatusInput = z.infer<
  typeof requestStatusSchema
>;
