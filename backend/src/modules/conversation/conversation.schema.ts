import { z } from "zod";

export const conversationIdSchema = z.uuid();

export const conversationQuerySchema = z.object({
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
}).strict();

export const sendMessageSchema = z.strictObject({
  conversationId: z.uuid(),

  clientMessageId: z.uuid(),

  content: z
    .string()
    .trim()
    .min(1)
    .max(2000),
});


export const messageCursorSchema = z.strictObject({
  createdAt: z.iso.datetime(),
  id: z.uuid(),
});

export const messageHistoryQuerySchema = z
  .strictObject({
    limit: z.coerce
      .number()
      .int()
      .min(1)
      .max(50)
      .default(30),

    cursor: z
      .string()
      .min(1)
      .max(512)
      .optional(),

    direction: z
      .enum(["older", "newer"])
      .default("older"),
  })
  .refine(
    (query) =>
      query.direction !== "newer" ||
      Boolean(query.cursor),
    {
      message:
        "A cursor is required for forward pagination",
      path: ["cursor"],
    }
  );

export const markAsReadSchema = z.strictObject({
  conversationId: z.uuid(),

  messageIds: z
    .array(z.uuid())
    .min(1)
    .max(100),
});


export type SendMessageInput = z.infer<
  typeof sendMessageSchema
>;

export type ConversationQuery = z.infer<
  typeof conversationQuerySchema
>;

export type MessageCursor = z.infer<
  typeof messageCursorSchema
>;

export type MessageHistoryQuery = z.infer<
  typeof messageHistoryQuerySchema
>;

export type MarkAsReadInput = z.infer<
  typeof markAsReadSchema
>;
