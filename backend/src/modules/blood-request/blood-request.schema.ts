import { z } from "zod";

import {
  BloodGroup,
  RequestUrgency,
} from "../../generated/prisma/enums.js";

// SHARED BLOOD REQUEST FIELDS
const baseRequestSchema = z.object({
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
      (value) =>
        new Date(value).getTime() > Date.now(),
      "Deadline must be in the future"
    ),
});

// CREATE BLOOD REQUEST
export const createRequestSchema =
  baseRequestSchema.extend({
    latitude: z
      .number()
      .min(-90)
      .max(90)
      .optional(),

    longitude: z
      .number()
      .min(-180)
      .max(180)
      .optional(),
  }).refine(
    (data) =>
      (data.latitude === undefined) ===
      (data.longitude === undefined),
    {
      message:
        "Latitude and longitude must be provided together",

      path: ["latitude"],
    }
  );

// UPDATE BLOOD REQUEST
export const updateRequestSchema =
  baseRequestSchema
    .partial()
    .strict()
    .refine(
      (data) => Object.keys(data).length > 0,
      "Provide at least one field to update"
    );

// REQUEST ID
export const requestIdSchema = z.uuid();

// UPDATE REQUEST STATUS
export const requestStatusSchema = z.object({
  status: z.enum([
    "FULFILLED",
    "CANCELLED",
  ]),
});

// REQUEST LIST QUERY
export const requestQuerySchema = z.object({
  bloodGroup: z.enum(BloodGroup).optional(),

  urgency: z.enum(RequestUrgency).optional(),

  city: z
    .string()
    .trim()
    .min(2)
    .max(100)
    .optional(),

  page: z.coerce
    .number()
    .int()
    .min(1)
    .default(1),

  limit: z.coerce
    .number()
    .int()
    .min(1)
    .max(50)
    .default(20),
});

// INFERRED TYPES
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