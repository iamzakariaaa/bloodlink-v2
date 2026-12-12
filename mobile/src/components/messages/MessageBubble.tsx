import {
  View,
  Text,
  StyleSheet,
} from "react-native";

import type {
  Message,
} from "../../types/conversation.types";

interface Props {
  message: Message;
  currentUserId: string;
}

export default function MessageBubble({
  message,
  currentUserId,
}: Props) {
  const isOwnMessage =
    message.senderId === currentUserId;

  const isRead = Boolean(message.readAt);

  const time = new Date(
    message.createdAt
  ).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });

  return (
    <View
      style={[
        styles.container,
        isOwnMessage
          ? styles.ownContainer
          : styles.otherContainer,
      ]}
    >
      <View
        style={[
          styles.bubble,
          isOwnMessage
            ? styles.ownBubble
            : styles.otherBubble,
        ]}
      >
        <Text
          selectable
          style={[
            styles.message,
            isOwnMessage && styles.ownMessage,
          ]}
        >
          {message.content}
        </Text>

        <View style={styles.footer}>
          <Text
            style={[
              styles.time,
              isOwnMessage && styles.ownTime,
            ]}
          >
            {time}
          </Text>

          {/* READ RECEIPT */}
          {isOwnMessage && (
            <Text
              style={[
                styles.receipt,
                isRead && styles.seenReceipt,
              ]}
            >
              {isRead ? "✓✓ Seen" : "✓ Sent"}
            </Text>
          )}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    marginVertical: 4,
  },

  ownContainer: {
    alignItems: "flex-end",
  },

  otherContainer: {
    alignItems: "flex-start",
  },

  bubble: {
    maxWidth: "82%",
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 18,
  },

  ownBubble: {
    backgroundColor: "#DC2626",
    borderBottomRightRadius: 4,
  },

  otherBubble: {
    backgroundColor: "#F1F5F9",
    borderBottomLeftRadius: 4,
  },

  message: {
    color: "#111827",
    fontSize: 15,
    lineHeight: 22,
  },

  ownMessage: {
    color: "#FFFFFF",
  },

  footer: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-end",
    marginTop: 5,
    gap: 6,
  },

  time: {
    fontSize: 10,
    color: "#6B7280",
  },

  ownTime: {
    color: "#FECACA",
  },

  receipt: {
    fontSize: 10,
    color: "#FECACA",
  },

  seenReceipt: {
    color: "#FFFFFF",
    fontWeight: "700",
  },
});