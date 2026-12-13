import { prisma } from "../../config/database.js";
import { AppError } from "../../utils/AppError.js";
import {encodeNotificationCursor,decodeNotificationCursor} from "../../utils/notificationCursor.js";
import {createNotificationSchema} from "./notification.schema.js";
import type {CreateNotificationInput,NotificationQuery} from "./notification.schema.js";
import {domainEvents} from "../../events/domain-events.js";

// FIELDS RETURNED TO THE CLIENT
const notificationSelect = {
  id: true,
  type: true,
  title: true,
  body: true,
  data: true,
  readAt: true,
  createdAt: true,
} as const;

export const notificationService = {

  // 1. CREATE A NOTIFICATION
  async createNotification(
    input: CreateNotificationInput
  ) {
    const validated =
      createNotificationSchema.parse(input);

    const {
      userId,
      type,
      title,
      body,
      data,
      dedupKey,
    } = validated;

    // NOTIFICATION WITHOUT A DEDUPLICATION KEY
    if (!dedupKey) {
      const notification =
        await prisma.notification.create({
          data: {
            userId,
            type,
            title,
            body,
            data,
          },

          select: notificationSelect,
        });

      // NEW — ANNOUNCE PERSISTED NOTIFICATION
      domainEvents.publish(
        "notification.created",
        {
          userId,
          notificationId: notification.id,
        }
      );

      return {
        notification,
        isNew: true,
      };
    }

    // ATOMIC INSERT WITH DUPLICATE PROTECTION
    const inserted =
      await prisma.notification.createManyAndReturn({
        data: [
          {
            userId,
            type,
            title,
            body,
            data,
            dedupKey,
          },
        ],

        skipDuplicates: true,

        select: notificationSelect,
      });

    const notification = inserted[0];

    // NEW NOTIFICATION WAS CREATED
    if (notification) {
      // NEW — ANNOUNCE PERSISTED NOTIFICATION
      domainEvents.publish(
        "notification.created",
        {
          userId,
          notificationId: notification.id,
        }
      );

      return {
        notification,
        isNew: true,
      };
    }

    // RECOVER EXISTING NOTIFICATION
    const existing =
      await prisma.notification.findUnique({
        where: {
          userId_dedupKey: {
            userId,
            dedupKey,
          },
        },

        select: notificationSelect,
      });

    if (!existing) {
      throw new AppError(
        409,
        "Unable to recover notification"
      );
    }

    return {
      notification: existing,
      isNew: false,
    };
  },

  // 2. LIST USER NOTIFICATIONS
  async listMine(
    userId: string,
    query: NotificationQuery
  ) {
    const cursor = query.cursor
      ? decodeNotificationCursor(query.cursor)
      : null;

    const cursorDate = cursor
      ? new Date(cursor.createdAt)
      : null;

    const rows =
      await prisma.notification.findMany({
        where: {
          userId,

          // OPTIONAL UNREAD FILTER
          ...(query.filter === "unread"
            ? { readAt: null }
            : {}),

          // CURSOR BOUNDARY
          ...(cursor && cursorDate
            ? {
                OR: [
                  {
                    createdAt: {
                      lt: cursorDate,
                    },
                  },

                  {
                    createdAt: cursorDate,

                    id: {
                      lt: cursor.id,
                    },
                  },
                ],
              }
            : {}),
        },

        select: notificationSelect,

        orderBy: [
          {
            createdAt: "desc",
          },

          {
            id: "desc",
          },
        ],

        take: query.limit + 1,
      });

    const hasMore =
      rows.length > query.limit;

    const notifications = hasMore
      ? rows.slice(0, query.limit)
      : rows;

    const lastNotification =
      notifications[notifications.length - 1];

    const nextCursor =
      hasMore && lastNotification
        ? encodeNotificationCursor(
            lastNotification
          )
        : null;

    return {
      notifications,

      pagination: {
        limit: query.limit,
        hasMore,
        nextCursor,
      },
    };
  },

  // 3. RETRIEVE UNREAD COUNT
  async getUnreadCount(
    userId: string
  ) {
    const unreadCount =
      await prisma.notification.count({
        where: {
          userId,
          readAt: null,
        },
      });

    return {
      unreadCount,
    };
  },

  // 4. MARK ONE NOTIFICATION AS READ
  async markAsRead(
    userId: string,
    notificationId: string
  ) {
    const readAt = new Date();

    const updated =
      await prisma.notification.updateManyAndReturn({
        where: {
          id: notificationId,
          userId,
          readAt: null,
        },

        data: {
          readAt,
        },

        select: notificationSelect,
      });

    const notification = updated[0];

    if (notification) {
      // NEW — NOTIFICATION STATE CHANGED
      domainEvents.publish(
        "notification.read",
        {
          userId,
        }
      );

      return notification;
    }

    // ALREADY READ OR DOES NOT EXIST
    const existing =
      await prisma.notification.findFirst({
        where: {
          id: notificationId,
          userId,
        },

        select: notificationSelect,
      });

    if (!existing) {
      throw new AppError(
        404,
        "Notification not found"
      );
    }

    return existing;
  },
  
  async markAllAsRead(
    userId: string
  ) {
    const readAt = new Date();

    const result =
      await prisma.notification.updateMany({
        where: {
          userId,
          readAt: null,
        },

        data: {
          readAt,
        },
      });

    // ONLY PUBLISH WHEN SOMETHING CHANGED
    if (result.count > 0) {
      domainEvents.publish(
        "notification.read",
        {
          userId,
        }
      );
    }

    return {
      updatedCount: result.count,
      readAt,
    };
  },
};