import { apiRequest } from "./client";

import type {
  NotificationPreferences,
  UpdateNotificationPreferencesInput,
} from "../types/notification-preference.types";

interface ApiResponse<T> {
  success: boolean;
  data: T;
}

export const notificationPreferenceApi = {
  async getMine(
    token: string
  ): Promise<NotificationPreferences> {
    const response = await apiRequest<
      ApiResponse<NotificationPreferences>
    >(
      "/notifications/preferences",
      { method: "GET" },
      token
    );

    return response.data;
  },

  async updateMine(
    input: UpdateNotificationPreferencesInput,
    token: string
  ): Promise<NotificationPreferences> {
    const response = await apiRequest<
      ApiResponse<NotificationPreferences>
    >(
      "/notifications/preferences",
      {
        method: "PATCH",
        body: JSON.stringify(input),
      },
      token
    );

    return response.data;
  },
};