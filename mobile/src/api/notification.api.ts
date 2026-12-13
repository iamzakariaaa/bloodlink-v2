import { apiRequest } from "./client";

import type {
  Notification,
  NotificationFilter,
  NotificationList,
  NotificationUnreadCount,
  MarkAllNotificationsResult,
} from "../types/notification.types";

interface ApiResponse<T> {
  success: boolean;
  data: T;
}

export const notificationApi = {
  // RETRIEVE NOTIFICATIONS
  async listMine(
    token: string,
    cursor: string | null = null,
    filter: NotificationFilter = "all"
  ): Promise<NotificationList> {
    const cursorQuery = cursor
      ? `&cursor=${encodeURIComponent(cursor)}`
      : "";

    const response =
      await apiRequest<ApiResponse<NotificationList>>(
        `/notifications?limit=20&filter=${filter}${cursorQuery}`,
        {
          method: "GET",
        },
        token
      );

    return response.data;
  },

  // RETRIEVE UNREAD COUNT
  async getUnreadCount(
    token: string
  ): Promise<NotificationUnreadCount> {
    const response =
      await apiRequest<ApiResponse<NotificationUnreadCount>>(
        "/notifications/unread-count",
        {
          method: "GET",
        },
        token
      );

    return response.data;
  },

  // MARK ONE NOTIFICATION AS READ
  async markAsRead(
    notificationId: string,
    token: string
  ): Promise<Notification> {
    const response =
      await apiRequest<ApiResponse<Notification>>(
        `/notifications/${notificationId}/read`,
        {
          method: "PATCH",
        },
        token
      );

    return response.data;
  },

  // MARK ALL NOTIFICATIONS AS READ
  async markAllAsRead(
    token: string
  ): Promise<MarkAllNotificationsResult> {
    const response =
      await apiRequest<ApiResponse<MarkAllNotificationsResult>>(
        "/notifications/read-all",
        {
          method: "PATCH",
        },
        token
      );

    return response.data;
  },
};