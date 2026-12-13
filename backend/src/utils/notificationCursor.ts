import { AppError } from "./AppError.js";

import {
  notificationCursorSchema,
} from "../modules/notification/notification.schema.js";

import type {
  NotificationCursor,
} from "../modules/notification/notification.schema.js";

export function encodeNotificationCursor(
  notification: {
    id: string;
    createdAt: Date;
  }
): string {
  const cursor: NotificationCursor = {
    id: notification.id,

    createdAt:
      notification.createdAt.toISOString(),
  };

  return Buffer.from(
    JSON.stringify(cursor),
    "utf8"
  ).toString("base64url");
}

export function decodeNotificationCursor(
  cursor: string
): NotificationCursor {
  try {
    const decoded = Buffer.from(
      cursor,
      "base64url"
    ).toString("utf8");

    return notificationCursorSchema.parse(
      JSON.parse(decoded)
    );

  } catch {
    throw new AppError(
      400,
      "Invalid notification cursor"
    );
  }
}