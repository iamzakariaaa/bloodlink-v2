import {
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

import {
  Ionicons,
} from "@expo/vector-icons";

import type {
  ComponentProps,
} from "react";

import type {
  Notification,
  NotificationType,
} from "../../types/notification.types";

interface Props {
  notification: Notification;
  onPress: (notification: Notification) => void;
  disabled?: boolean;
}

type IconName =
  ComponentProps<typeof Ionicons>["name"];

interface NotificationAppearance {
  icon: IconName;
  color: string;
  background: string;
}

const appearanceMap: Record<
  NotificationType,
  NotificationAppearance
> = {
  NEARBY_BLOOD_REQUEST: {
    icon: "water-outline",
    color: "#DC2626",
    background: "#FEE2E2",
  },

  DONATION_RESPONSE_CREATED: {
    icon: "person-add-outline",
    color: "#2563EB",
    background: "#DBEAFE",
  },

  DONATION_RESPONSE_ACCEPTED: {
    icon: "checkmark-circle-outline",
    color: "#16A34A",
    background: "#DCFCE7",
  },

  DONATION_RESPONSE_DECLINED: {
    icon: "close-circle-outline",
    color: "#DC2626",
    background: "#FEE2E2",
  },

  DONATION_RESPONSE_WITHDRAWN: {
    icon: "person-remove-outline",
    color: "#D97706",
    background: "#FEF3C7",
  },

  BLOOD_REQUEST_FULFILLED: {
    icon: "heart-outline",
    color: "#16A34A",
    background: "#DCFCE7",
  },

  BLOOD_REQUEST_CANCELLED: {
    icon: "ban-outline",
    color: "#D97706",
    background: "#FEF3C7",
  },

  NEW_MESSAGE: {
    icon: "chatbubble-outline",
    color: "#7C3AED",
    background: "#EDE9FE",
  },
};

function formatNotificationTime(
  value: string
): string {
  const date = new Date(value);

  const minutes = Math.max(
    0,
    Math.floor(
      (Date.now() - date.getTime()) / 60_000
    )
  );

  if (minutes < 1) {
    return "Just now";
  }

  if (minutes < 60) {
    return `${minutes} min ago`;
  }

  const hours = Math.floor(minutes / 60);

  if (hours < 24) {
    return `${hours}h ago`;
  }

  const days = Math.floor(hours / 24);

  if (days < 7) {
    return `${days}d ago`;
  }

  return date.toLocaleDateString();
}

export default function NotificationCard({
  notification,
  onPress,
  disabled = false,
}: Props) {
  const unread =
    notification.readAt === null;

  const appearance =
    appearanceMap[notification.type] ?? {
      icon: "notifications-outline",
      color: "#6B7280",
      background: "#F3F4F6",
    };

  return (
    <TouchableOpacity
      activeOpacity={0.7}
      disabled={disabled}
      onPress={() => onPress(notification)}
      accessibilityRole="button"
      accessibilityLabel={
        `${unread ? "Unread" : "Read"} notification. ` +
        `${notification.title}. ${notification.body}`
      }
      style={[
        styles.card,
        unread && styles.unreadCard,
      ]}
    >
      <View
        style={[
          styles.iconContainer,
          {
            backgroundColor:
              appearance.background,
          },
        ]}
      >
        <Ionicons
          name={appearance.icon}
          size={24}
          color={appearance.color}
        />
      </View>

      <View style={styles.content}>
        <Text
          style={[
            styles.title,
            unread && styles.unreadTitle,
          ]}
        >
          {notification.title}
        </Text>

        <Text style={styles.body}>
          {notification.body}
        </Text>

        <Text style={styles.time}>
          {formatNotificationTime(
            notification.createdAt
          )}
        </Text>
      </View>

      {unread && (
        <View style={styles.unreadDot} />
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: "row",
    alignItems: "flex-start",
    padding: 16,
    gap: 12,
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },

  unreadCard: {
    backgroundColor: "#FFF5F5",
    borderColor: "#FECACA",
  },

  iconContainer: {
    width: 46,
    height: 46,
    borderRadius: 23,
    alignItems: "center",
    justifyContent: "center",
  },

  content: {
    flex: 1,
    gap: 5,
  },

  title: {
    fontSize: 15,
    fontWeight: "500",
    color: "#111827",
  },

  unreadTitle: {
    fontWeight: "700",
  },

  body: {
    fontSize: 13,
    lineHeight: 19,
    color: "#6B7280",
  },

  time: {
    fontSize: 12,
    color: "#9CA3AF",
    marginTop: 3,
  },

  unreadDot: {
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: "#DC2626",
    marginTop: 5,
  },
});