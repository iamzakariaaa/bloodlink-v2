import { prisma } from "../../config/database.js";
import { AppError } from "../../utils/AppError.js";
import { Prisma } from "../../generated/prisma/client.js";
import type {
  ConversationQuery,
  SendMessageInput,
} from "./conversation.schema.js";
import {
  encodeMessageCursor,
  decodeMessageCursor,
} from "../../utils/messageCursor.js";

import type {
  MessageHistoryQuery,
} from "./conversation.schema.js";

const conversationSelect = {
  id: true,
  donationResponseId: true,
  createdAt: true,
  updatedAt: true,

  donationResponse: {
    select: {
      id: true,
      status: true,
      donorId: true,

      donor: {
        select: {
          id: true,
          fullName: true,
        },
      },

      request: {
        select: {
          id: true,
          userId: true,
          bloodGroup: true,
          hospital: true,
          status: true,
          neededBy: true,

          user: {
            select: {
              id: true,
              fullName: true,
            },
          },
        },
      },
    },
  },
} as const;

const messageSelect = {
  id: true,
  conversationId: true,
  senderId: true,
  content: true,
  createdAt: true,
  readAt: true,

  sender: {
    select: {
      id: true,
      fullName: true,
    },
  },
} as const;

export const conversationService = {

  // VERIFY CONVERSATION MEMBERSHIP
  async getAuthorizedConversation(
    conversationId: string,
    userId: string
  ) {
    const conversation =
      await prisma.conversation.findFirst({
        where: {
          id: conversationId,

          donationResponse: {
            OR: [
              {
                donorId: userId,
              },
              {
                request: {
                  userId,
                },
              },
            ],
          },
        },

        select: conversationSelect,
      });

    if (!conversation) {
      throw new AppError(
        404,
        "Conversation not found"
      );
    }

    return conversation;
  },

  // LIST USER'S CONVERSATIONS
  async listMine(
    userId: string,
    query: ConversationQuery
  ) {
    const where = {
      donationResponse: {
        OR: [
          {
            donorId: userId,
          },
          {
            request: {
              userId,
            },
          },
        ],
      },
    };

    const [conversations, total] =
      await prisma.$transaction([
        prisma.conversation.findMany({
          where,

          select: {
            ...conversationSelect,

            messages: {
              select: messageSelect,
              orderBy: [
                { createdAt: "desc" },
                { id: "desc" },
              ],
              take: 1,
            },

            _count: {
              select: {
                messages: {
                  where: {
                    senderId: {
                      not: userId,
                    },
                    readAt: null,
                  },
                },
              },
            },
          },

          skip: (query.page - 1) * query.limit,
          take: query.limit,

          orderBy: [
            { updatedAt: "desc" },
            { id: "desc" },
          ],
        }),

        prisma.conversation.count({
          where,
        }),
      ]);

    return {
      conversations: conversations.map(
        ({ messages, _count, ...conversation }) => ({
          ...conversation,
          lastMessage: messages[0] ?? null,
          unreadCount: _count.messages,
        })
      ),

      pagination: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.ceil(
          total / query.limit
        ),
      },
    };
  },

 

  // RETRIEVE MESSAGE HISTORY
 async listMessages(
    conversationId: string,
    userId: string,
    query: MessageHistoryQuery
  ) {
    const conversation =
      await this.getAuthorizedConversation(
        conversationId,
        userId
      );

    const cursor = query.cursor
      ? decodeMessageCursor(query.cursor)
      : null;

    const cursorDate = cursor
      ? new Date(cursor.createdAt)
      : null;

    const isForward =
      query.direction === "newer";

    const comparison = isForward
      ? "gt"
      : "lt";

    const sortDirection = isForward
      ? "asc"
      : "desc";

    const rows = await prisma.message.findMany({
      where: {
        conversationId,

        ...(cursor && cursorDate
          ? {
              OR: [
                {
                  createdAt: {
                    [comparison]: cursorDate,
                  },
                },
                {
                  createdAt: cursorDate,

                  id: {
                    [comparison]: cursor.id,
                  },
                },
              ],
            }
          : {}),
      },

      select: messageSelect,

      orderBy: [
        {
          createdAt: sortDirection,
        },
        {
          id: sortDirection,
        },
      ],

      take: query.limit + 1,
    });

    const hasMore =
      rows.length > query.limit;

    const messages = hasMore
      ? rows.slice(0, query.limit)
      : rows;

    const firstMessage = messages[0];

    const lastMessage =
      messages[messages.length - 1];

    const nextCursor =
      hasMore && lastMessage
        ? encodeMessageCursor(lastMessage)
        : null;

    // Forward synchronization checkpoint.
    const newestMessage = isForward
      ? lastMessage
      : firstMessage;

    const syncCursor = newestMessage
      ? encodeMessageCursor(newestMessage)
      : !cursor && !isForward
        ? encodeMessageCursor({
            id: "00000000-0000-4000-8000-000000000000",
            createdAt: new Date(0),
          })
        : null;

    const response =
      conversation.donationResponse;

    const canSendMessages =
      response.status === "ACCEPTED" &&
      response.request.status === "OPEN" &&
      response.request.neededBy.getTime() >
        Date.now();

    return {
      conversation,
      canSendMessages,
      messages,

      pagination: {
        limit: query.limit,
        hasMore,
        nextCursor,
        syncCursor,
      },
    };
  },

 async sendMessage(
    userId: string,
    input: SendMessageInput
  ) {
    await this.getAuthorizedConversation(
      input.conversationId,
      userId
    );

    const findExisting = async () => {
      const existing = await prisma.message.findFirst({
        where: {
          senderId: userId,
          clientMessageId: input.clientMessageId,
        },

        select: messageSelect,
      });

      if (!existing) {
        return null;
      }

      if (
        existing.conversationId !== input.conversationId ||
        existing.content !== input.content
      ) {
        throw new AppError(
          409,
          "Client message ID has already been used"
        );
      }

      return existing;
    };

    const existing = await findExisting();

    if (existing) {
      return {
        message: existing,
        isNew: false,
      };
    }

    try {
      const message = await this.persistMessage(
        userId,
        input
      );

      return {
        message,
        isNew: true,
      };

    } catch (error) {
      const recovered = await findExisting();

      if (recovered) {
        return {
          message: recovered,
          isNew: false,
        };
      }

      throw error;
    }
  },

  // SEND AND PERSIST A MESSAGE
  async persistMessage(
    userId: string,
    input: SendMessageInput
  ) {
    try {
      return await prisma.$transaction(
        async (tx) => {
          const conversation =
            await tx.conversation.findFirst({
              where: {
                id: input.conversationId,

                donationResponse: {
                  OR: [
                    {
                      donorId: userId,
                    },
                    {
                      request: {
                        userId,
                      },
                    },
                  ],
                },
              },

              select: conversationSelect,
            });

          if (!conversation) {
            throw new AppError(
              404,
              "Conversation not found"
            );
          }

          const response =
            conversation.donationResponse;

          if (
            response.status !== "ACCEPTED" ||
            response.request.status !== "OPEN" ||
            response.request.neededBy <= new Date()
          ) {
            throw new AppError(
              409,
              "This conversation is read-only"
            );
          }

          const message = await tx.message.create({
            data: {
              conversationId: conversation.id,
              senderId: userId,
              clientMessageId: input.clientMessageId,
              content: input.content,
            },

            select: messageSelect,
          });

          await tx.conversation.update({
            where: {
              id: conversation.id,
            },
            data: {
              updatedAt: new Date(),
            },
          });

          return message;
        },

        {
          isolationLevel:
            Prisma.TransactionIsolationLevel.Serializable,
        }
      );
    } catch (error) {
      if (
        error instanceof
          Prisma.PrismaClientKnownRequestError &&
        error.code === "P2034"
      ) {
        throw new AppError(
          409,
          "Concurrent update detected. Please try again."
        );
      }

      throw error;
    }
  },
   // GET TOTAL UNREAD MESSAGE COUNT
  async getUnreadCount(userId: string) {
    const unreadCount = await prisma.message.count({
      where: {
        senderId: {
          not: userId,
        },

        readAt: null,

        conversation: {
          donationResponse: {
            OR: [
              {
                donorId: userId,
              },
              {
                request: {
                  userId,
                },
              },
            ],
          },
        },
      },
    });

    return {
      unreadCount,
    };
  },

  // MARK RECEIVED MESSAGES AS READ
async markAsRead(
  conversationId: string,
  userId: string,
  messageIds: string[]
) {
  return prisma.$transaction(async (tx) => {
    const conversation =
      await tx.conversation.findFirst({
        where: {
          id: conversationId,

          donationResponse: {
            OR: [
              {
                donorId: userId,
              },
              {
                request: {
                  userId,
                },
              },
            ],
          },
        },

        select: {
          id: true,
        },
      });

    if (!conversation) {
      throw new AppError(
        404,
        "Conversation not found"
      );
    }

    const readAt = new Date();

    const messages =
      await tx.message.updateManyAndReturn({
        where: {
          id: {
            in: messageIds,
          },

          conversationId,

          senderId: {
            not: userId,
          },

          readAt: null,
        },

        data: {
          readAt,
        },

        select: {
          id: true,
          senderId: true,
          readAt: true,
        },
      });

    return {
      conversationId,
      readBy: userId,
      messages,
    };
  });
},
};