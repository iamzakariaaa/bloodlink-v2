import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

import * as Crypto from "expo-crypto";

import {
  SafeAreaView,
} from "react-native-safe-area-context";

import { useAuth } from "../../context/AuthContext";

import {
  useMessaging,
} from "../../context/MessagingContext";

import {
  conversationApi,
} from "../../api/conversation.api";

import {
  getOtherParticipant,
} from "../../utils/conversation";

import MessageBubble from
  "../../components/messages/MessageBubble";

import type {
  Conversation,
  Message,
  ReadResult,
  MessageHistory,
} from "../../types/conversation.types";

import type {
  MessagingSocket,
} from "../../services/socket.service";

interface Props {
  conversation: Conversation;
  socket: MessagingSocket | null;
  isConnected: boolean;
  onClose: () => void;
}

function mergeMessages(
  existing: Message[],
  incoming: Message[]
): Message[] {
  
  if (incoming.length === 0) {
    return existing;
  }

  const messageMap = new Map<string, Message>();

  for (const message of existing) {
    messageMap.set(message.id, message);
  }

  let changed = false;
  let needsSorting = false;

  for (const message of incoming) {
    const previous = messageMap.get(message.id);

    const readAt =
      previous?.readAt ??
      message.readAt ??
      null;

    // NEW MESSAGE
    if (!previous) {
      messageMap.set(message.id, {
        ...message,
        readAt,
      });

      changed = true;
      needsSorting = true;

      continue;
    }

    // CHECK WHETHER THE RECORD ACTUALLY CHANGED
    if (
      previous.readAt === readAt &&
      previous.content === message.content &&
      previous.createdAt === message.createdAt &&
      previous.sender.fullName ===
        message.sender.fullName
    ) {
      continue;
    }

    if (
      previous.createdAt !== message.createdAt
    ) {
      needsSorting = true;
    }

    messageMap.set(message.id, {
      ...message,
      readAt,
    });

    changed = true;
  }

  // NO CHANGES: PRESERVE THE ARRAY REFERENCE
  if (!changed) {
    return existing;
  }

  const merged = Array.from(
    messageMap.values()
  );

  // SORT ONLY WHEN ORDER MAY HAVE CHANGED
  if (needsSorting) {
    merged.sort(
      (a, b) =>
        new Date(b.createdAt).getTime() -
          new Date(a.createdAt).getTime() ||
        b.id.localeCompare(a.id)
    );
  }

  return merged;
}

export default function ChatScreen({
  conversation,
  socket,
  isConnected,
  onClose,
}: Props) {
  const {
    user,
    authenticatedRequest,
  } = useAuth();

  const {
    refreshUnreadCount,
    isForeground,
  } = useMessaging();

  const currentUserId = user?.id;
  const conversationId = conversation.id;

  const requestRef = useRef(authenticatedRequest);
  requestRef.current = authenticatedRequest;

  const mountedRef = useRef(false);
  const loadingRef = useRef(false);
  const sendingRef = useRef(false);

  // IDEMPOTENT MESSAGE SENDING
  const pendingSendRef = useRef<{
    clientMessageId: string;
    content: string;
  } | null>(null);

  // PREVENT DUPLICATE READ REQUESTS
  const pendingReadIds = useRef(
    new Set<string>()
  );

  // STORE RECEIPTS THAT MAY ARRIVE BEFORE MESSAGES
  const readReceiptCache = useRef(
    new Map<string, string>()
  );

  const [messages, setMessages] =
    useState<Message[]>([]);

  const [draft, setDraft] = useState("");

  const [loading, setLoading] = useState(true);

  const [loadingOlder, setLoadingOlder] =
    useState(false);

  const [sending, setSending] = useState(false);

  const [joined, setJoined] = useState(false);

  const [canSendMessages, setCanSendMessages] =
    useState(false);

  // CURSOR-BASED PAGINATION
  const [nextCursor, setNextCursor] =
    useState<string | null>(null);

  const historyInitializedRef =
    useRef(false);

  // RECONNECTION RECOVERY CHECKPOINT
  const syncCursorRef =
    useRef<string | null>(null);

  const [hasMore, setHasMore] =
    useState(false);

  const [error, setError] =
    useState<string | null>(null);

  const participant = getOtherParticipant(
    conversation,
    user!.id
  );

  const response = conversation.donationResponse;

  const bloodGroup = response.request.bloodGroup
    .replace("_POSITIVE", "+")
    .replace("_NEGATIVE", "-");

  // MERGE INCOMING MESSAGES WITH CACHED RECEIPTS
  const addMessages = useCallback(
    (incoming: Message[]) => {
      const updated = incoming.map((message) => ({
        ...message,

        readAt:
          message.readAt ??
          readReceiptCache.current.get(
            message.id
          ) ??
          null,
      }));

      setMessages((previous) =>
        mergeMessages(previous, updated)
      );
    },
    []
  );

  // APPLY READ RECEIPTS
  const applyReadReceipts = useCallback(
    (result: ReadResult) => {
      if (
        result.conversationId !== conversationId ||
        result.messages.length === 0
      ) {
        return;
      }

      const receipts = new Map<string, string>();

      for (const receipt of result.messages) {
        receipts.set(
          receipt.id,
          receipt.readAt
        );

        readReceiptCache.current.set(
          receipt.id,
          receipt.readAt
        );
      }

      setMessages((previous) =>
        previous.map((message) => {
          const readAt = receipts.get(message.id);

          if (!readAt || message.readAt) {
            return message;
          }

          return {
            ...message,
            readAt,
          };
        })
      );
    },
    [conversationId]
  );

  // RETRIEVE MESSAGE HISTORY
  const loadMessages = useCallback(
    async (
      cursor: string | null = null
    ): Promise<void> => {
      if (loadingRef.current) {
        return;
      }

      loadingRef.current = true;

      if (cursor !== null) {
        setLoadingOlder(true);
      }

      try {
        const result: MessageHistory =
          await requestRef.current<MessageHistory>(
            (token): Promise<MessageHistory> =>
              conversationApi.listMessages(
                conversationId,
                cursor,
                token
              )
          );

        if (!mountedRef.current) {
          return;
        }

        addMessages(result.messages);

        // INITIALIZE THE RECOVERY CHECKPOINT
        if (
          cursor === null &&
          !historyInitializedRef.current
        ) {
          syncCursorRef.current =
            result.pagination.syncCursor;
        }

        setCanSendMessages(
          result.canSendMessages
        );

        // UPDATE THE OLDER-HISTORY CURSOR ONLY
        // ON INITIAL LOAD OR AN OLDER PAGE
        if (
          cursor !== null ||
          !historyInitializedRef.current
        ) {
          setNextCursor(
            result.pagination.nextCursor
          );

          setHasMore(
            result.pagination.hasMore
          );

          historyInitializedRef.current = true;
        }

      } catch (err) {
        if (!mountedRef.current) {
          return;
        }

        setError(
          err instanceof Error
            ? err.message
            : "Unable to retrieve messages"
        );

      } finally {
        loadingRef.current = false;

        if (mountedRef.current) {
          setLoading(false);
          setLoadingOlder(false);
        }
      }
    },
    [
      conversationId,
      addMessages,
    ]
  );

  // RECOVER MISSED MESSAGES
  const recoverMissedMessages = useCallback(
    async (): Promise<void> => {
      if (loadingRef.current) {
        return;
      }

      let cursor: string | null =
        syncCursorRef.current;

      // NO SYNCHRONIZATION CHECKPOINT YET
      if (!cursor) {
        await loadMessages(null);
        return;
      }

      loadingRef.current = true;

      try {
        let hasMore = true;
        let batches = 0;

        // RECOVER UP TO 10 BATCHES PER SYNCHRONIZATION
        while (
          hasMore &&
          mountedRef.current &&
          batches < 10
        ) {
          const currentCursor: string = cursor;

          const result: MessageHistory =
            await requestRef.current<MessageHistory>(
              (token): Promise<MessageHistory> =>
                conversationApi.listMessages(
                  conversationId,
                  currentCursor,
                  token,
                  "newer"
                )
            );

          if (!mountedRef.current) {
            return;
          }

          addMessages(result.messages);

          setCanSendMessages(
            result.canSendMessages
          );

          const nextSyncCursor: string | null =
            result.pagination.syncCursor;

          // PREVENT A NON-PROGRESSING LOOP
          if (
            !nextSyncCursor ||
            nextSyncCursor === cursor
          ) {
            break;
          }

          cursor = nextSyncCursor;

          // ADVANCE THE RECOVERY CHECKPOINT
          syncCursorRef.current = cursor;

          hasMore =
            result.pagination.hasMore;

          batches++;
        }

      } catch (err) {
        if (!mountedRef.current) {
          return;
        }

        console.warn(
          "Message recovery failed:",
          err
        );

      } finally {
        loadingRef.current = false;
      }
    },
    [
      conversationId,
      addMessages,
      loadMessages,
    ]
  );

  // COMPONENT LIFECYCLE
  useEffect(() => {
    mountedRef.current = true;

    void loadMessages(null);

    return () => {
      mountedRef.current = false;

      pendingReadIds.current.clear();

      readReceiptCache.current.clear();
    };
  }, [loadMessages]);

  // LISTEN FOR REAL-TIME READ RECEIPTS
  useEffect(() => {
    if (!socket) {
      return;
    }

    function handleReadReceipt(
      result: ReadResult
    ) {
      if (!mountedRef.current) {
        return;
      }

      applyReadReceipts(result);
    }

    socket.on(
      "message:read",
      handleReadReceipt
    );

    return () => {
      socket.off(
        "message:read",
        handleReadReceipt
      );
    };
  }, [
    socket,
    applyReadReceipts,
  ]);

  // JOIN ROOM AND RECEIVE LIVE MESSAGES
  useEffect(() => {
    setJoined(false);

    if (
      !socket ||
      !isConnected ||
      !isForeground
    ) {
      return;
    }

    let active = true;

    function handleNewMessage(
      message: Message
    ) {
      if (
        !active ||
        message.conversationId !== conversationId
      ) {
        return;
      }

      addMessages([message]);
    }

    socket.on(
      "message:new",
      handleNewMessage
    );

    socket.timeout(10000).emit(
      "conversation:join",
      conversationId,
      (joinError, result) => {
        if (!active) {
          if (socket.connected && result?.success) {
            socket.emit(
              "conversation:leave",
              conversationId,
              () => {}
            );
          }

          return;
        }

        if (joinError || !result?.success) {
          setError(
            result?.message ??
              "Unable to join conversation"
          );

          return;
        }

        setJoined(true);
        setError(null);

        // RECOVER MISSED MESSAGES AFTER JOINING
        void (async () => {
          await recoverMissedMessages();

          if (active) {
            await loadMessages(null);
          }
        })();
      }
    );

    return () => {
      active = false;

      socket.off(
        "message:new",
        handleNewMessage
      );

      if (socket.connected) {
        socket.emit(
          "conversation:leave",
          conversationId,
          () => {}
        );
      }
    };
  }, [
    socket,
    isConnected,
    isForeground,
    conversationId,
    loadMessages,
    addMessages,
    recoverMissedMessages,
  ]);

  // AUTOMATICALLY MARK INCOMING MESSAGES AS READ
  useEffect(() => {
    if (
      !socket?.connected ||
      !isConnected ||
      !joined ||
      !isForeground ||
      !currentUserId ||
      loading
    ) {
      return;
    }

    const pending = pendingReadIds.current;

    const unreadIds = messages
      .filter(
        (message) =>
          message.senderId !== currentUserId &&
          !message.readAt &&
          !pending.has(message.id)
      )
      .map((message) => message.id);

    if (unreadIds.length === 0) {
      return;
    }

    // BACKEND ACCEPTS MAXIMUM 100 IDS PER REQUEST
    for (
      let index = 0;
      index < unreadIds.length;
      index += 100
    ) {
      const batch = unreadIds.slice(
        index,
        index + 100
      );

      for (const id of batch) {
        pending.add(id);
      }

      socket.timeout(10000).emit(
        "conversation:read",
        {
          conversationId,
          messageIds: batch,
        },
        (readError, result) => {
          for (const id of batch) {
            pending.delete(id);
          }

          if (!mountedRef.current) {
            return;
          }

          if (readError || !result?.success) {
            console.warn(
              "Unable to acknowledge read messages"
            );

            return;
          }

          // APPLY SERVER-CONFIRMED RECEIPTS
          applyReadReceipts(result.data);

          // UPDATE GLOBAL NAVIGATOR BADGE
          void refreshUnreadCount();
        }
      );
    }
  }, [
    messages,
    socket,
    isConnected,
    joined,
    isForeground,
    currentUserId,
    loading,
    conversationId,
    applyReadReceipts,
    refreshUnreadCount,
  ]);

  // PERIODIC HISTORY SYNCHRONIZATION
  useEffect(() => {
    if (!isForeground) {
      return;
    }

    const timer = setInterval(async () => {
      if (loadingRef.current) {
        return;
      }

      // RECOVER ANY MISSING MESSAGES
      await recoverMissedMessages();

      // REFRESH RECENT READ RECEIPTS AND STATUS
      if (mountedRef.current) {
        await loadMessages(null);
      }
    }, 20000);

    return () => {
      clearInterval(timer);
    };
  }, [
    loadMessages,
    recoverMissedMessages,
    isForeground,
  ]);

  // SEND A NEW MESSAGE
  function sendMessage() {
    const content = draft.trim();

    if (
      !content ||
      !socket?.connected ||
      !joined ||
      !isForeground ||
      !canSendMessages ||
      sendingRef.current
    ) {
      return;
    }

    // REUSE THE OPERATION ID WHEN RETRYING
    // THE SAME MESSAGE
    if (
      !pendingSendRef.current ||
      pendingSendRef.current.content !== content
    ) {
      pendingSendRef.current = {
        clientMessageId: Crypto.randomUUID(),
        content,
      };
    }

    const pending = pendingSendRef.current;

    sendingRef.current = true;

    setSending(true);
    setError(null);

    socket.timeout(10000).emit(
      "message:send",
      {
        conversationId,

        clientMessageId: pending.clientMessageId,

        content,
      },
      (sendError, result) => {
        sendingRef.current = false;

        if (!mountedRef.current) {
          return;
        }

        setSending(false);

        // KEEP THE OPERATION ID ON TIMEOUT
        if (sendError || !result) {
          setError(
            "Message status is uncertain. " +
            "You can safely retry the same message."
          );

          void loadMessages(null);

          return;
        }

        if (!result.success) {
          setError(result.message);

          void loadMessages(null);

          return;
        }

        // MESSAGE CONFIRMED BY THE SERVER
        addMessages([result.data]);

        // THE OPERATION IS NOW COMPLETE
        pendingSendRef.current = null;

        setDraft((previous) =>
          previous.trim() === content
            ? ""
            : previous
        );
      }
    );
  }

  // LOAD OLDER MESSAGES
  function loadOlderMessages() {
    if (
      hasMore &&
      nextCursor !== null &&
      !loading &&
      !loadingOlder &&
      !loadingRef.current
    ) {
      void loadMessages(nextCursor);
    }
  }

  const composerEnabled =
    canSendMessages &&
    isConnected &&
    joined &&
    isForeground;

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        style={styles.container}
        behavior={
          Platform.OS === "ios"
            ? "padding"
            : "height"
        }
      >
        {/* HEADER */}
        <View style={styles.header}>
          <TouchableOpacity
            onPress={onClose}
            style={styles.backButton}
            accessibilityLabel="Back to conversations"
          >
            <Text style={styles.backText}>
              {"‹"}
            </Text>
          </TouchableOpacity>

          <View style={styles.avatar}>
            <Text style={styles.avatarText}>
              {participant.fullName
                .charAt(0)
                .toUpperCase()}
            </Text>
          </View>

          <View style={styles.headerInfo}>
            <Text
              style={styles.name}
              numberOfLines={1}
            >
              {participant.fullName}
            </Text>

            <View style={styles.statusRow}>
              <View
                style={[
                  styles.statusDot,
                  {
                    backgroundColor:
                      isConnected && joined
                        ? "#16A34A"
                        : "#F59E0B",
                  },
                ]}
              />

              <Text style={styles.status}>
                {isConnected && joined
                  ? "Connected"
                  : isConnected
                    ? "Joining conversation..."
                    : "Reconnecting..."}
              </Text>
            </View>
          </View>
        </View>

        {/* DONATION DETAILS */}
        <View style={styles.requestBanner}>
          <Text style={styles.requestTitle}>
            {bloodGroup} · Blood donation
          </Text>

          <Text style={styles.requestDetails}>
            {response.request.hospital}
          </Text>
        </View>

        {/* ERROR */}
        {error && (
          <TouchableOpacity
            style={styles.errorBox}
            onPress={() => {
              setError(null);
              void loadMessages(null);
            }}
          >
            <Text style={styles.errorText}>
              {error}
            </Text>
          </TouchableOpacity>
        )}

        {/* MESSAGE HISTORY */}
        {loading ? (
          <View style={styles.center}>
            <ActivityIndicator
              size="large"
              color="#DC2626"
            />
          </View>
        ) : (
          <FlatList
            style={styles.messageList}
            data={messages}
            inverted={messages.length > 0}
            keyExtractor={(item) => item.id}
            renderItem={({ item }) => (
              <MessageBubble
                message={item}
                currentUserId={user!.id}
              />
            )}
            contentContainerStyle={
              messages.length === 0
                ? styles.emptyList
                : styles.listContent
            }
            onEndReached={
              loadOlderMessages
            }
            onEndReachedThreshold={0.3}
            keyboardShouldPersistTaps="handled"
            ListEmptyComponent={
              <View style={styles.empty}>
                <Text style={styles.emptyTitle}>
                  No messages yet
                </Text>

                <Text style={styles.emptyText}>
                  Start coordinating your blood
                  donation here.
                </Text>
              </View>
            }
            ListFooterComponent={
              loadingOlder ? (
                <ActivityIndicator
                  color="#DC2626"
                  style={styles.olderLoader}
                />
              ) : undefined
            }
          />
        )}

        {/* MESSAGE COMPOSER */}
        {!loading && !canSendMessages ? (
          <View style={styles.readOnlyBox}>
            <Text style={styles.readOnlyText}>
              This conversation is read-only,
              or its status is currently unavailable.
            </Text>
          </View>
        ) : (
          <View style={styles.composer}>
            <TextInput
              style={styles.input}
              placeholder={
                composerEnabled
                  ? "Type a message..."
                  : "Waiting for connection..."
              }
              placeholderTextColor="#9CA3AF"
              value={draft}
              onChangeText={setDraft}
              multiline
              maxLength={2000}
              editable={
                composerEnabled && !sending
              }
            />

            <TouchableOpacity
              style={[
                styles.sendButton,
                (
                  !composerEnabled ||
                  !draft.trim() ||
                  sending
                ) && styles.disabledButton,
              ]}
              onPress={sendMessage}
              disabled={
                !composerEnabled ||
                !draft.trim() ||
                sending
              }
              accessibilityLabel="Send message"
            >
              {sending ? (
                <ActivityIndicator
                  color="#FFFFFF"
                  size="small"
                />
              ) : (
                <Text style={styles.sendText}>
                  {"➤"}
                </Text>
              )}
            </TouchableOpacity>
          </View>
        )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },

  container: {
    flex: 1,
  },

  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#E5E7EB",
  },

  backButton: {
    paddingRight: 8,
  },

  backText: {
    fontSize: 36,
    color: "#111827",
    lineHeight: 40,
  },

  avatar: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: "#FEE2E2",
    alignItems: "center",
    justifyContent: "center",
  },

  avatarText: {
    fontSize: 18,
    fontWeight: "700",
    color: "#DC2626",
  },

  headerInfo: {
    flex: 1,
  },

  name: {
    fontSize: 17,
    fontWeight: "700",
    color: "#111827",
  },

  statusRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    marginTop: 4,
  },

  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },

  status: {
    fontSize: 12,
    color: "#6B7280",
  },

  requestBanner: {
    backgroundColor: "#FEF2F2",
    paddingHorizontal: 16,
    paddingVertical: 12,
  },

  requestTitle: {
    color: "#DC2626",
    fontSize: 14,
    fontWeight: "600",
  },

  requestDetails: {
    color: "#6B7280",
    fontSize: 12,
    marginTop: 4,
  },

  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },

  messageList: {
    flex: 1,
  },

  listContent: {
    paddingVertical: 12,
  },

  emptyList: {
    flexGrow: 1,
    justifyContent: "center",
  },

  empty: {
    padding: 32,
    alignItems: "center",
    gap: 8,
  },

  emptyTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: "#111827",
  },

  emptyText: {
    fontSize: 14,
    color: "#6B7280",
    textAlign: "center",
  },

  olderLoader: {
    margin: 16,
  },

  composer: {
    flexDirection: "row",
    alignItems: "flex-end",
    padding: 12,
    gap: 10,
    borderTopWidth: 1,
    borderTopColor: "#E5E7EB",
    backgroundColor: "#FFFFFF",
  },

  input: {
    flex: 1,
    minHeight: 44,
    maxHeight: 120,
    borderRadius: 24,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 15,
    color: "#111827",
    backgroundColor: "#F1F5F9",
  },

  sendButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "#DC2626",
    alignItems: "center",
    justifyContent: "center",
  },

  sendText: {
    fontSize: 22,
    color: "#FFFFFF",
  },

  disabledButton: {
    opacity: 0.4,
  },

  readOnlyBox: {
    padding: 16,
    backgroundColor: "#F1F5F9",
  },

  readOnlyText: {
    fontSize: 13,
    textAlign: "center",
    color: "#6B7280",
  },

  errorBox: {
    padding: 12,
    backgroundColor: "#FEF2F2",
  },

  errorText: {
    color: "#DC2626",
    fontSize: 13,
    textAlign: "center",
  },
});