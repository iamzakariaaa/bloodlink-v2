import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
} from "react-native";

import type {
  ConversationPreview,
} from "../../types/conversation.types";

import {
  getOtherParticipant,
} from "../../utils/conversation";

interface Props {
  conversation: ConversationPreview;
  currentUserId: string;
  onPress: () => void;
}

export default function ConversationCard({
  conversation,
  currentUserId,
  onPress,
}: Props) {
  const participant = getOtherParticipant(
    conversation,
    currentUserId
  );

  const lastMessage = conversation.lastMessage;

  const unreadCount = conversation.unreadCount ?? 0;

  const response = conversation.donationResponse;

  const isActive =
    response.status === "ACCEPTED" &&
    response.request.status === "OPEN" &&
    new Date(response.request.neededBy).getTime() >
      Date.now();

  const bloodGroup = response.request.bloodGroup
    .replace("_POSITIVE", "+")
    .replace("_NEGATIVE", "-");

  const timestamp = new Date(
    lastMessage?.createdAt ?? conversation.createdAt
  );

  return (
    <TouchableOpacity
      style={styles.card}
      activeOpacity={0.7}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${participant.fullName}, ${unreadCount} unread messages`}
    >
      <View style={styles.avatar}>
        <Text style={styles.avatarText}>
          {participant.fullName.charAt(0).toUpperCase()}
        </Text>
      </View>

      <View style={styles.content}>
        <View style={styles.topRow}>
          <Text
            style={[
              styles.name,
              unreadCount > 0 && styles.unreadName,
            ]}
            numberOfLines={1}
          >
            {participant.fullName}
          </Text>

          <Text
            style={[
              styles.time,
              unreadCount > 0 && styles.unreadTime,
            ]}
          >
            {timestamp.toLocaleDateString(undefined, {
              month: "short",
              day: "numeric",
            })}
          </Text>
        </View>

        <Text
          style={[
            styles.preview,
            unreadCount > 0 && styles.unreadPreview,
          ]}
          numberOfLines={1}
        >
          {lastMessage
            ? `${lastMessage.senderId === currentUserId
                ? "You: "
                : ""}${lastMessage.content}`
            : "Start a conversation"}
        </Text>

        <View style={styles.bottomRow}>
          <Text style={styles.bloodGroup}>
            {bloodGroup}
          </Text>

          <Text
            style={styles.hospital}
            numberOfLines={1}
          >
            {response.request.hospital}
          </Text>

          {!isActive && (
            <Text style={styles.closed}>
              Closed
            </Text>
          )}

          {/* UNREAD MESSAGE BADGE */}
          {unreadCount > 0 && (
            <View style={styles.unreadBadge}>
              <Text style={styles.unreadBadgeText}>
                {unreadCount > 99
                  ? "99+"
                  : unreadCount}
              </Text>
            </View>
          )}
        </View>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
    backgroundColor: "#FFFFFF",
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
    gap: 12,
  },

  avatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: "#FEE2E2",
    justifyContent: "center",
    alignItems: "center",
  },

  avatarText: {
    fontSize: 22,
    fontWeight: "700",
    color: "#DC2626",
  },

  content: {
    flex: 1,
    gap: 5,
  },

  topRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },

  name: {
    flex: 1,
    fontSize: 16,
    fontWeight: "600",
    color: "#111827",
  },

  unreadName: {
    fontWeight: "700",
  },

  time: {
    fontSize: 12,
    color: "#9CA3AF",
  },

  unreadTime: {
    color: "#DC2626",
    fontWeight: "600",
  },

  preview: {
    fontSize: 14,
    color: "#6B7280",
  },

  unreadPreview: {
    color: "#111827",
    fontWeight: "600",
  },

  bottomRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },

  bloodGroup: {
    fontSize: 12,
    color: "#DC2626",
    fontWeight: "700",
  },

  hospital: {
    flex: 1,
    fontSize: 12,
    color: "#6B7280",
  },

  closed: {
    fontSize: 11,
    color: "#6B7280",
    backgroundColor: "#F1F5F9",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
  },

  unreadBadge: {
    minWidth: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: "#DC2626",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 6,
  },

  unreadBadgeText: {
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "700",
  },
});