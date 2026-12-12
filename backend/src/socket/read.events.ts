import type { Server, Socket } from "socket.io";

import {
  conversationService,
} from "../modules/conversation/conversation.service.js";

import {
  markAsReadSchema,
} from "../modules/conversation/conversation.schema.js";

import {
  ensureActiveSocket,
} from "./socket-auth.middleware.js";

import {
  emitToUser,
} from "./socket.notifications.js";

import { AppError } from "../utils/AppError.js";

import {
  messageReadLimiter,
} from "./socket.rate-limit.js";

type ReadResult = Awaited<
  ReturnType<typeof conversationService.markAsRead>
>;

type ReadAcknowledgement = (
  result:
    | {
        success: true;
        data: ReadResult;
      }
    | {
        success: false;
        message: string;
      }
) => void;

export function registerReadEvents(
  io: Server,
  socket: Socket
): void {
  socket.on(
    "conversation:read",
    async (
      data: unknown,
      acknowledge?: ReadAcknowledgement
    ) => {
      const reply =
        typeof acknowledge === "function"
          ? acknowledge
          : () => {};

      let result: ReadResult;

      const userId = socket.data.userId;

      const rateLimit =
        messageReadLimiter.consume(userId);

      if (!rateLimit.allowed) {
        reply({
          success: false,
          message: "Too many read requests. Try again shortly.",
        });

        return;
      }

      try {
        if (!(await ensureActiveSocket(socket))) {
          reply({
            success: false,
            message: "Unauthorized",
          });

          return;
        }

        const input = markAsReadSchema.parse(data);

        result = await conversationService.markAsRead(
          input.conversationId,
          userId,
          input.messageIds
        );

      } catch (error) {
        reply({
          success: false,
          message:
            error instanceof AppError
              ? error.message
              : "Unable to mark messages as read",
        });

        return;
      }

      reply({
        success: true,
        data: result,
      });

      try {
        // Identify the original senders.
        const senderIds = new Set(
          result.messages.map(
            (message) => message.senderId
          )
        );

        // Notify the senders about Seen receipts.
        await Promise.allSettled(
          Array.from(senderIds).map(
            (senderId) =>
              emitToUser(
                io,
                senderId,
                "message:read",
                {
                  conversationId:
                    result.conversationId,

                  readBy: userId,

                  messages:
                    result.messages.filter(
                      (message) =>
                        message.senderId === senderId
                    ),
                }
              )
          )
        );

        // Synchronize the reader's other devices.
        await emitToUser(
          io,
          userId,
          "message:read",
          result
        );

        // Recalculate the reader's unread count.
        await emitToUser(
          io,
          userId,
          "unread:updated",
          {
            conversationId:
              result.conversationId,
          }
        );

      } catch (error) {
        console.error(
          "Read notification failed:",
          error
        );
      }
    }
  );
}