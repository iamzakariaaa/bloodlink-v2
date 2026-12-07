import { z } from "zod";

export const createResponseSchema = z.object({
  requestId: z.uuid(),

  message: z
    .string()
    .trim()
    .max(500)
    .nullable()
    .optional(),
}).strict();

export const responseIdSchema = z.uuid();

export const responseRequestIdSchema = z.uuid();

export const updateResponseStatusSchema = z.object({
  status: z.enum([
    "ACCEPTED",
    "DECLINED",
    "WITHDRAWN",
  ]),
}).strict();

export const responseQuerySchema = z.object({
  page: z.coerce
    .number()
    .int()
    .min(1)
    .max(10000)
    .default(1),

  limit: z.coerce
    .number()
    .int()
    .min(1)
    .max(50)
    .default(20),
});

export type CreateResponseInput = z.infer<
  typeof createResponseSchema
>;

export type UpdateResponseStatusInput = z.infer<
  typeof updateResponseStatusSchema
>;

export type ResponseQuery = z.infer<
  typeof responseQuerySchema
>;
