import { AppError } from "./AppError.js";

import {
  messageCursorSchema,
} from "../modules/conversation/conversation.schema.js";

import type {
  MessageCursor,
} from "../modules/conversation/conversation.schema.js";

export function encodeMessageCursor(
  message: {
    id: string;
    createdAt: Date;
  }
): string {
  const cursor: MessageCursor = {
    id: message.id,

    createdAt:
      message.createdAt.toISOString(),
  };

  return Buffer.from(
    JSON.stringify(cursor),
    "utf8"
  ).toString("base64url");
}

export function decodeMessageCursor(
  cursor: string
): MessageCursor {
  try {
    const decoded = Buffer.from(
      cursor,
      "base64url"
    ).toString("utf8");

    return messageCursorSchema.parse(
      JSON.parse(decoded)
    );

  } catch {
    throw new AppError(
      400,
      "Invalid message cursor"
    );
  }
}