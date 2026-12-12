import type { Socket } from "socket.io";

import {
  conversationService,
} from "../modules/conversation/conversation.service.js";

import {
  conversationIdSchema,
} from "../modules/conversation/conversation.schema.js";

import {
  getConversationRoom,
} from "./socket.rooms.js";

import {
  ensureActiveSocket,
} from "./socket-auth.middleware.js";

import {
  conversationJoinLimiter,
} from "./socket.rate-limit.js";

type EventAcknowledgement = (result: {
  success: boolean;
  message?: string;
}) => void;

export function registerConversationEvents(
  socket: Socket
): void {

  // JOIN A PRIVATE CONVERSATION
  socket.on(
    "conversation:join",
    async (
      data: unknown,
      acknowledge?: EventAcknowledgement
    ) => {
      const reply =
        typeof acknowledge === "function"
          ? acknowledge
          : () => {};

      const rateLimit =
        conversationJoinLimiter.consume(
          socket.data.userId
        );

      if (!rateLimit.allowed) {
        reply({
          success: false,
          message:
            "Too many conversation join requests. " +
            "Try again shortly.",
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

        const conversationId =
          conversationIdSchema.parse(data);

        await conversationService.getAuthorizedConversation(
          conversationId,
          socket.data.userId
        );

        await socket.join(
          getConversationRoom(conversationId)
        );

        reply({
          success: true,
        });

      } catch {
        reply({
          success: false,
          message: "Unable to join conversation",
        });
      }
    }
  );

  // LEAVE A CONVERSATION
  socket.on(
    "conversation:leave",
    async (
      data: unknown,
      acknowledge?: EventAcknowledgement
    ) => {
      const reply =
        typeof acknowledge === "function"
          ? acknowledge
          : () => {};

      try {
        const conversationId =
          conversationIdSchema.parse(data);

        await socket.leave(
          getConversationRoom(conversationId)
        );

        reply({
          success: true,
        });

      } catch {
        reply({
          success: false,
          message: "Unable to leave conversation",
        });
      }
    }
  );
}