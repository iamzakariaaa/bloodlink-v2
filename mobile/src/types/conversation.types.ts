import type { BloodGroup } from "./profile.types";

import type {
  BloodRequest,
  Pagination,
} from "./bloodRequest.types";

import type {
  DonationResponseStatus,
} from "./donationResponse.types";

export interface ConversationParticipant {
  id: string;
  fullName: string;
}

export interface Message {
  id: string;
  conversationId: string;
  senderId: string;
  content: string;
  createdAt: string;
  readAt: string | null;
  sender: ConversationParticipant;
}

export interface Conversation {
  id: string;
  donationResponseId: string;
  createdAt: string;
  updatedAt: string;

  donationResponse: {
    id: string;
    status: DonationResponseStatus;
    donorId: string;

    donor: ConversationParticipant;

    request: {
      id: string;
      userId: string;
      bloodGroup: BloodGroup;
      hospital: string;
      status: BloodRequest["status"];
      neededBy: string;

      user: ConversationParticipant;
    };
  };
}

export interface ConversationPreview extends Conversation {
  lastMessage: Message | null;
  unreadCount: number;
}

export interface ConversationList {
  conversations: ConversationPreview[];
  pagination: Pagination;
}

export interface CursorPagination {
  limit: number;
  hasMore: boolean;
  nextCursor: string | null;
  syncCursor: string | null;
}

export interface MessageHistory {
  conversation: Conversation;
  canSendMessages: boolean;
  messages: Message[];
  pagination: CursorPagination;
}

export interface SendMessageInput {
  conversationId: string;
  clientMessageId: string;
  content: string;
}

export interface RoomAcknowledgement {
  success: boolean;
  message?: string;
}

export type MessageAcknowledgement =
  | {
      success: true;
      data: Message;
    }
  | {
      success: false;
      message: string;
    };

export type SocketConnectionStatus =
  | "disconnected"
  | "connecting"
  | "connected"
  | "reconnecting"
  | "error";

export interface UnreadCount {
  unreadCount: number;
}

export interface MarkAsReadInput {
  conversationId: string;
  messageIds: string[];
}

export interface ReadReceipt {
  id: string;
  senderId: string;
  readAt: string;
}

export interface ReadResult {
  conversationId: string;
  readBy: string;
  messages: ReadReceipt[];
}

export type ReadAcknowledgement =
  | {
      success: true;
      data: ReadResult;
    }
  | {
      success: false;
      message: string;
    };