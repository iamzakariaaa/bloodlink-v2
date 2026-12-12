import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import {
  ActivityIndicator,
  FlatList,
  Modal,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

import {
  SafeAreaView,
} from "react-native-safe-area-context";

import {
  useFocusEffect,
  useIsFocused,
} from "@react-navigation/native";

import { useAuth } from "../../context/AuthContext";

import {
  conversationApi,
} from "../../api/conversation.api";

import {
  useMessaging,
} from "../../context/MessagingContext";

import ConversationCard from
  "../../components/messages/ConversationCard";

import ChatScreen from "./ChatScreen";

import type {
  ConversationPreview,
} from "../../types/conversation.types";

export default function MessagesScreen() {
  const {
    user,
    authenticatedRequest,
  } = useAuth();

  const isFocused = useIsFocused();

  const {
    socket,
    status,
    error: socketError,
    isConnected,
    reconnect,
    unreadCount,
    refreshUnreadCount,
    isForeground,
  } = useMessaging();

  const requestRef =
    useRef(authenticatedRequest);

  requestRef.current = authenticatedRequest;

  const requestVersion = useRef(0);

  const busyRef = useRef(false);

  const [conversations, setConversations] =
    useState<ConversationPreview[]>([]);

  const [selectedConversation, setSelectedConversation] =
    useState<ConversationPreview | null>(null);

  const [loading, setLoading] = useState(true);

  const [refreshing, setRefreshing] =
    useState(false);

  const [loadingMore, setLoadingMore] =
    useState(false);

  const [page, setPage] = useState(1);

  const [hasMore, setHasMore] = useState(false);

  const [error, setError] =
    useState<string | null>(null);

  // LOAD CONVERSATIONS
  const loadConversations = useCallback(
    async (
      targetPage = 1,
      refresh = false,
      silent = false
    ) => {
      if (busyRef.current && targetPage > 1) {
        return;
      }

      const version =
        ++requestVersion.current;

      busyRef.current = true;

      if (targetPage > 1) {
        setLoadingMore(true);
      } else if (refresh) {
        setRefreshing(true);
      } else if (!silent) {
        setLoading(true);
      }

      setError(null);

      try {
        const result =
          await requestRef.current(
            (token) =>
              conversationApi.listMine(
                targetPage,
                token
              )
          );

        if (
          version !== requestVersion.current
        ) {
          return;
        }

        setConversations((previous) => {
          if (targetPage === 1) {
            return result.conversations;
          }

          const merged = new Map<
            string,
            ConversationPreview
          >();

          for (const item of previous) {
            merged.set(item.id, item);
          }

          for (const item of result.conversations) {
            merged.set(item.id, item);
          }

          return Array.from(
            merged.values()
          );
        });

        setPage(targetPage);

        setHasMore(
          targetPage <
            result.pagination.totalPages
        );

      } catch (err) {
        if (
          version !== requestVersion.current
        ) {
          return;
        }

        setError(
          err instanceof Error
            ? err.message
            : "Unable to load conversations"
        );

      } finally {
        if (
          version === requestVersion.current
        ) {
          busyRef.current = false;
          setLoading(false);
          setRefreshing(false);
          setLoadingMore(false);
        }
      }
    },
    []
  );

  // REFRESH WHEN THE TAB OPENS
  useFocusEffect(
    useCallback(() => {
      void loadConversations(1);

      void refreshUnreadCount();

      return () => {
        requestVersion.current++;
        busyRef.current = false;

        setSelectedConversation(null);
      };
    }, [
      loadConversations,
      refreshUnreadCount,
    ])
  );

  // REAL-TIME CONVERSATION PREVIEW UPDATES
  useEffect(() => {
    if (
      !socket ||
      !isFocused ||
      !isForeground ||
      selectedConversation
    ) {
      return;
    }

    function refreshPreviews() {
      void loadConversations(
        1,
        false,
        true
      );
    }

    socket.on(
      "unread:updated",
      refreshPreviews
    );

    socket.on(
      "message:read",
      refreshPreviews
    );

    return () => {
      socket.off(
        "unread:updated",
        refreshPreviews
      );

      socket.off(
        "message:read",
        refreshPreviews
      );
    };
  }, [
    socket,
    isFocused,
    isForeground,
    selectedConversation,
    loadConversations,
  ]);

  // SYNCHRONIZE AFTER SOCKET RECONNECTION
  useEffect(() => {
    if (
      !isConnected ||
      !isFocused ||
      !isForeground ||
      selectedConversation
    ) {
      return;
    }

    void loadConversations(
      1,
      false,
      true
    );
  }, [
    isConnected,
    isFocused,
    isForeground,
    selectedConversation,
    loadConversations,
  ]);

  // PERIODIC FALLBACK REFRESH
  useEffect(() => {
    if (
      !isFocused ||
      !isForeground ||
      selectedConversation
    ) {
      return;
    }

    const timer = setInterval(() => {
      if (!busyRef.current && page === 1) {
        void loadConversations(
          1,
          false,
          true
        );
      }
    }, 15000);

    return () => {
      clearInterval(timer);
    };
  }, [
    isFocused,
    isForeground,
    selectedConversation,
    loadConversations,
    page,
  ]);

  // CLOSE CHAT AND SYNCHRONIZE UNREAD COUNTS
  function closeChat() {
    setSelectedConversation(null);

    void loadConversations(
      1,
      false,
      true
    );

    void refreshUnreadCount();
  }

  // PULL-TO-REFRESH
  function refreshConversations() {
    void loadConversations(1, true);

    void refreshUnreadCount();
  }

  // LOAD NEXT PAGE
  function loadMore() {
    if (
      hasMore &&
      !loading &&
      !refreshing &&
      !loadingMore &&
      !busyRef.current
    ) {
      void loadConversations(page + 1);
    }
  }

  const statusLabels = {
    disconnected: "Disconnected",
    connecting: "Connecting...",
    connected: "Connected",
    reconnecting: "Reconnecting...",
    error: "Connection unavailable",
  };

  if (!user) {
    return null;
  }

  return (
    <SafeAreaView
      style={styles.safeArea}
      edges={["top"]}
    >
      {/* HEADER */}
      <View style={styles.header}>
        <View style={styles.titleRow}>
          <Text style={styles.title}>
            Messages
          </Text>

          {unreadCount > 0 && (
            <View style={styles.headerBadge}>
              <Text style={styles.headerBadgeText}>
                {unreadCount > 99
                  ? "99+"
                  : unreadCount} unread
              </Text>
            </View>
          )}
        </View>

        <Text style={styles.subtitle}>
          Coordinate your blood donations
        </Text>

        <View style={styles.statusRow}>
          <View
            style={[
              styles.statusDot,
              {
                backgroundColor: isConnected
                  ? "#16A34A"
                  : "#F59E0B",
              },
            ]}
          />

          <Text style={styles.statusText}>
            {statusLabels[status]}
          </Text>

          {!isConnected && (
            <TouchableOpacity
              onPress={reconnect}
            >
              <Text style={styles.retryText}>
                Reconnect
              </Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* CONNECTION ERROR */}
      {socketError && !isConnected && (
        <View style={styles.warningBox}>
          <Text style={styles.warningText}>
            {socketError}. You can still
            view message history.
          </Text>
        </View>
      )}

      {/* API ERROR */}
      {error && (
        <TouchableOpacity
          style={styles.errorBox}
          onPress={refreshConversations}
        >
          <Text style={styles.errorText}>
            {error}. Tap to retry.
          </Text>
        </TouchableOpacity>
      )}

      {/* CONVERSATION LIST */}
      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator
            size="large"
            color="#DC2626"
          />
        </View>
      ) : (
        <FlatList
          data={conversations}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <ConversationCard
              conversation={item}
              currentUserId={user.id}
              onPress={() =>
                setSelectedConversation(item)
              }
            />
          )}
          refreshing={refreshing}
          onRefresh={refreshConversations}
          onEndReached={loadMore}
          onEndReachedThreshold={0.3}
          contentContainerStyle={
            conversations.length === 0
              ? styles.emptyList
              : undefined
          }
          ListEmptyComponent={
            <View style={styles.empty}>
              <View style={styles.emptyIcon}>
                <Text style={styles.emptyIconText}>
                  {"💬"}
                </Text>
              </View>

              <Text style={styles.emptyTitle}>
                No conversations yet
              </Text>

              <Text style={styles.emptyText}>
                Conversations appear when a
                donation response is accepted.
              </Text>
            </View>
          }
          ListFooterComponent={
            loadingMore ? (
              <ActivityIndicator
                color="#DC2626"
                style={styles.loader}
              />
            ) : undefined
          }
        />
      )}

      {/* CHAT MODAL */}
      <Modal
        visible={selectedConversation !== null}
        animationType="slide"
        presentationStyle="fullScreen"
        onRequestClose={closeChat}
      >
        {selectedConversation && (
          <ChatScreen
            key={selectedConversation.id}
            conversation={selectedConversation}
            socket={socket}
            isConnected={isConnected}
            onClose={closeChat}
          />
        )}
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },

  header: {
    paddingHorizontal: 24,
    paddingTop: 16,
    paddingBottom: 20,
    gap: 6,
    borderBottomWidth: 1,
    borderBottomColor: "#E5E7EB",
  },

  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },

  title: {
    fontSize: 28,
    fontWeight: "700",
    color: "#111827",
  },

  headerBadge: {
    backgroundColor: "#FEE2E2",
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 20,
  },

  headerBadgeText: {
    color: "#DC2626",
    fontSize: 12,
    fontWeight: "700",
  },

  subtitle: {
    fontSize: 14,
    color: "#6B7280",
  },

  statusRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    marginTop: 8,
  },

  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },

  statusText: {
    fontSize: 12,
    color: "#6B7280",
  },

  retryText: {
    fontSize: 12,
    fontWeight: "600",
    color: "#DC2626",
    marginLeft: 8,
  },

  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },

  emptyList: {
    flexGrow: 1,
    justifyContent: "center",
  },

  empty: {
    alignItems: "center",
    padding: 32,
    gap: 12,
  },

  emptyIcon: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: "#FEF2F2",
    alignItems: "center",
    justifyContent: "center",
  },

  emptyIconText: {
    fontSize: 32,
  },

  emptyTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#111827",
  },

  emptyText: {
    fontSize: 14,
    lineHeight: 22,
    color: "#6B7280",
    textAlign: "center",
  },

  warningBox: {
    padding: 12,
    backgroundColor: "#FFFBEB",
  },

  warningText: {
    color: "#92400E",
    fontSize: 12,
    textAlign: "center",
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

  loader: {
    margin: 20,
  },
});