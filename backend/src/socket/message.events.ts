import type { Server, Socket } from "socket.io";

import { ZodError } from "zod";

import { AppError } from "../utils/AppError.js";

import {
  conversationService,
} from "../modules/conversation/conversation.service.js";

import {
  sendMessageSchema,
} from "../modules/conversation/conversation.schema.js";

import {
  getConversationRoom,
} from "./socket.rooms.js";

import {
  ensureActiveSocket,
} from "./socket-auth.middleware.js";

import {
  emitToUser,
} from "./socket.notifications.js";

import {
  messageSendLimiter,
} from "./socket.rate-limit.js";

type SendResult = Awaited<
  ReturnType<typeof conversationService.sendMessage>
>;

type SavedMessage = SendResult["message"];

type MessageAcknowledgement = (
  result:
    | {
        success: true;
        data: SavedMessage;
      }
    | {
        success: false;
        message: string;
      }
) => void;

export function registerMessageEvents(
  io: Server,
  socket: Socket
): void {
  socket.on(
    "message:send",
    async (
      data: unknown,
      acknowledge?: MessageAcknowledgement
    ) => {
      const reply =
        typeof acknowledge === "function"
          ? acknowledge
          : () => {};

      // RATE LIMITING
      const rateLimit =
        messageSendLimiter.consume(
          socket.data.userId
        );

      if (!rateLimit.allowed) {
        const retryAfterSeconds = Math.ceil(
          rateLimit.retryAfterMs / 1000
        );

        reply({
          success: false,
          message:
            `Too many messages. ` +
            `Try again in ${retryAfterSeconds} seconds.`,
        });

        return;
      }

      let result: SendResult;

      try {
        // AUTHENTICATE SESSION
        if (!(await ensureActiveSocket(socket))) {
          reply({
            success: false,
            message: "Unauthorized",
          });

          return;
        }

        // VALIDATE PAYLOAD
        const input =
          sendMessageSchema.parse(data);

        // PERSIST OR RECOVER EXISTING MESSAGE
        result =
          await conversationService.sendMessage(
            socket.data.userId,
            input
          );

      } catch (error) {
        if (error instanceof ZodError) {
          reply({
            success: false,
            message: "Invalid message data",
          });

          return;
        }

        if (error instanceof AppError) {
          reply({
            success: false,
            message: error.message,
          });

          return;
        }

        console.error(
          "Message persistence failed:",
          error
        );

        reply({
          success: false,
          message: "Unable to send message",
        });

        return;
      }

      const { message, isNew } = result;

      // ACKNOWLEDGE THE PERSISTED MESSAGE
      reply({
        success: true,
        data: message,
      });

      // DO NOT REBROADCAST IDEMPOTENT RETRIES
      if (!isNew) {
        return;
      }

      // BROADCAST THE NEW MESSAGE
      try {
        const room = getConversationRoom(
          message.conversationId
        );

        const recipients = await io
          .in(room)
          .fetchSockets();

        await Promise.allSettled(
          recipients.map(async (recipient) => {
            const target =
              io.sockets.sockets.get(
                recipient.id
              );

            if (!target) {
              return;
            }

            if (!(await ensureActiveSocket(target))) {
              return;
            }

            if (!target.rooms.has(room)) {
              return;
            }

            await conversationService.getAuthorizedConversation(
              message.conversationId,
              target.data.userId
            );

            if (
              target.connected &&
              target.rooms.has(room)
            ) {
              target.emit(
                "message:new",
                message
              );
            }
          })
        );

      } catch (error) {
        console.error(
          "Message broadcasting failed:",
          error
        );
      }

      // NOTIFY THE RECIPIENT
      try {
        const conversation =
          await conversationService.getAuthorizedConversation(
            message.conversationId,
            message.senderId
          );

        const response =
          conversation.donationResponse;

        const recipientId =
          response.donorId === message.senderId
            ? response.request.userId
            : response.donorId;

        // INVALIDATE THE CLIENT'S UNREAD COUNT
        await emitToUser(
          io,
          recipientId,
          "unread:updated",
          {
            conversationId:
              message.conversationId,
          }
        );

      } catch (error) {
        console.error(
          "Unread notification failed:",
          error
        );
      }
    }
  );
}