import { z } from "zod";

// NOTIFICATION ID
export const notificationIdSchema = z.uuid();

// NOTIFICATION CURSOR
export const notificationCursorSchema = z.strictObject({
  id: z.uuid(),

  createdAt: z.iso.datetime(),
});

// LIST NOTIFICATIONS QUERY
export const notificationQuerySchema = z.strictObject({
  limit: z.coerce
    .number()
    .int()
    .min(1)
    .max(50)
    .default(20),

  cursor: z.string()
    .min(1)
    .max(512)
    .optional(),

  filter: z.enum([
    "all",
    "unread",
  ]).default("all"),
});

// INTERNAL NOTIFICATION PAYLOADS
const requestDataSchema = z.strictObject({
  requestId: z.uuid(),
});

const responseDataSchema = z.strictObject({
  requestId: z.uuid(),
  responseId: z.uuid(),
});

const messageDataSchema = z.strictObject({
  conversationId: z.uuid(),
});

const baseNotificationSchema = z.object({
  userId: z.uuid(),

  title: z.string()
    .trim()
    .min(1)
    .max(150),

  body: z.string()
    .trim()
    .min(1)
    .max(500),

  dedupKey: z.string()
    .trim()
    .min(1)
    .max(200)
    .optional(),
});

// TYPE-SAFE NOTIFICATION PAYLOADS
export const createNotificationSchema =
  z.discriminatedUnion("type", [
    baseNotificationSchema.extend({
      type: z.literal("NEARBY_BLOOD_REQUEST"),
      data: requestDataSchema,
    }),

    baseNotificationSchema.extend({
      type: z.literal("DONATION_RESPONSE_CREATED"),
      data: responseDataSchema,
    }),

    baseNotificationSchema.extend({
      type: z.literal("DONATION_RESPONSE_ACCEPTED"),
      data: responseDataSchema,
    }),

    baseNotificationSchema.extend({
      type: z.literal("DONATION_RESPONSE_DECLINED"),
      data: responseDataSchema,
    }),

    baseNotificationSchema.extend({
      type: z.literal("DONATION_RESPONSE_WITHDRAWN"),
      data: responseDataSchema,
    }),

    baseNotificationSchema.extend({
      type: z.literal("BLOOD_REQUEST_FULFILLED"),
      data: requestDataSchema,
    }),

    baseNotificationSchema.extend({
      type: z.literal("BLOOD_REQUEST_CANCELLED"),
      data: requestDataSchema,
    }),

    baseNotificationSchema.extend({
      type: z.literal("NEW_MESSAGE"),
      data: messageDataSchema,
    }),
  ]);

export type NotificationCursor =
  z.infer<typeof notificationCursorSchema>;

export type NotificationQuery =
  z.infer<typeof notificationQuerySchema>;

export type CreateNotificationInput =
  z.infer<typeof createNotificationSchema>;