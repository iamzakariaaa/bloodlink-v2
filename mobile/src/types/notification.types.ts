export type NotificationType =
  | "NEARBY_BLOOD_REQUEST"
  | "DONATION_RESPONSE_CREATED"
  | "DONATION_RESPONSE_ACCEPTED"
  | "DONATION_RESPONSE_DECLINED"
  | "DONATION_RESPONSE_WITHDRAWN"
  | "BLOOD_REQUEST_FULFILLED"
  | "BLOOD_REQUEST_CANCELLED"
  | "NEW_MESSAGE";

export interface NotificationData {
  requestId?: string;
  responseId?: string;
  conversationId?: string;
}

export interface Notification {
  id: string;
  type: NotificationType;
  title: string;
  body: string;
  data: NotificationData | null;
  readAt: string | null;
  createdAt: string;
}

export type NotificationFilter =
  | "all"
  | "unread";

export interface NotificationPagination {
  limit: number;
  hasMore: boolean;
  nextCursor: string | null;
}

export interface NotificationList {
  notifications: Notification[];
  pagination: NotificationPagination;
}

export interface NotificationUnreadCount {
  unreadCount: number;
}

export interface MarkAllNotificationsResult {
  updatedCount: number;
  readAt: string;
}