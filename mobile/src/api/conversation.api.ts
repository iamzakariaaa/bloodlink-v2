import { apiRequest } from "./client";

import type {
  ConversationList,
  MessageHistory,
  UnreadCount,
} from "../types/conversation.types";

interface ApiResponse<T> {
  success: boolean;
  data: T;
}

export const conversationApi = {
  async listMine(
    page: number,
    token: string
  ): Promise<ConversationList> {
    const response = await apiRequest<
      ApiResponse<ConversationList>
    >(
      `/conversations?page=${page}&limit=20`,
      { method: "GET" },
      token
    );

    return response.data;
  },

  async listMessages(
    conversationId: string,
    cursor: string | null,
    token: string,
    direction: "older" | "newer" = "older"
  ): Promise<MessageHistory> {
    const cursorQuery = cursor
      ? `&cursor=${encodeURIComponent(cursor)}`
      : "";

    const response = await apiRequest<
      ApiResponse<MessageHistory>
    >(
      `/conversations/${conversationId}/messages?limit=30&direction=${direction}${cursorQuery}`,

      {
        method: "GET",
      },

      token
    );

    return response.data;
  },

  async getUnreadCount(
    token: string
  ): Promise<UnreadCount> {
    const response = await apiRequest<
      ApiResponse<UnreadCount>
    >(
      "/conversations/unread-count",
      { method: "GET" },
      token
    );

    return response.data;
  },
};