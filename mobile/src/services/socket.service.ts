import { io } from "socket.io-client";
import type { Socket } from "socket.io-client";

import type {
  Message,
  SendMessageInput,
  MessageAcknowledgement,
  RoomAcknowledgement,
  MarkAsReadInput,
  ReadAcknowledgement,
  ReadResult,
  UnreadCount,
} from "../types/conversation.types";

interface ServerToClientEvents {
  "message:new": (message: Message) => void;

  "message:read": (data: ReadResult) => void;

  "unread:updated": (data: UnreadCount) => void;

  "auth:expired": (data: {
    message: string;
  }) => void;

  "notification:new": (data: {
    notificationId: string;
  }) => void;

  "notification:updated": (
    data: Record<string, never>
  ) => void;

}

interface ClientToServerEvents {
  "conversation:join": (
    conversationId: string,
    acknowledge: (
      result: RoomAcknowledgement
    ) => void
  ) => void;

  "conversation:leave": (
    conversationId: string,
    acknowledge: (
      result: RoomAcknowledgement
    ) => void
  ) => void;

  "message:send": (
    input: SendMessageInput,
    acknowledge: (
      result: MessageAcknowledgement
    ) => void
  ) => void;

  "conversation:read": (
    input: MarkAsReadInput,
    acknowledge: (
      result: ReadAcknowledgement
    ) => void
  ) => void;
}

export type MessagingSocket = Socket<
  ServerToClientEvents,
  ClientToServerEvents
>;

export function createMessagingSocket(
  accessToken: string
): MessagingSocket {
  const apiUrl = process.env.EXPO_PUBLIC_API_URL;

  if (!apiUrl) {
    throw new Error("API URL is not configured");
  }

  const serverUrl = apiUrl
    .replace(/\/+$/, "")
    .replace(/\/api$/, "");

  return io(serverUrl, {
    auth: {
      token: accessToken,
    },

    autoConnect: false,

    transports: ["websocket"],

    reconnection: true,

    reconnectionDelay: 1000,

    reconnectionDelayMax: 5000,

    timeout: 10000,

    forceNew: true,
  });
}