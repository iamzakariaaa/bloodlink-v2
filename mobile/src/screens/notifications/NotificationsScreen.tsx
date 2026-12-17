import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import {
  ActivityIndicator,
  FlatList,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

import { SafeAreaView } from "react-native-safe-area-context";

import {
  useIsFocused,
  useNavigation,
} from "@react-navigation/native";

import type {
  BottomTabNavigationProp,
} from "@react-navigation/bottom-tabs";

import { Ionicons } from "@expo/vector-icons";

import { useAuth } from "../../context/AuthContext";

import {
  useNotifications,
} from "../../context/NotificationContext";

import {
  notificationApi,
} from "../../api/notification.api";

import NotificationCard from
  "../../components/notifications/NotificationCard";

import NotificationPreferences from
  "../../components/notifications/NotificationPreferences";

import type {
  Notification,
  NotificationFilter,
  NotificationList,
  MarkAllNotificationsResult,
} from "../../types/notification.types";
import { MainTabParamList } from "../../navigation/navigation.types";



type NavigationProp = BottomTabNavigationProp<
  MainTabParamList,
  "Notifications"
>;

// MERGE PAGINATED RESULTS WITHOUT DUPLICATES
function mergeNotifications(
  existing: Notification[],
  incoming: Notification[]
): Notification[] {
  const map = new Map<string, Notification>();

  for (const notification of existing) {
    map.set(notification.id, notification);
  }

  for (const notification of incoming) {
    const previous = map.get(notification.id);

    map.set(notification.id, {
      ...notification,
      readAt:
        previous?.readAt ??
        notification.readAt,
    });
  }

  return Array.from(map.values()).sort(
    (a, b) =>
      new Date(b.createdAt).getTime() -
        new Date(a.createdAt).getTime() ||
      b.id.localeCompare(a.id)
  );
}

export default function NotificationsScreen() {
  const navigation =
    useNavigation<NavigationProp>();

  const {
    user,
    authenticatedRequest,
  } = useAuth();

  const {
    unreadCount,
    revision,
    invalidateNotifications,
  } = useNotifications();

  const isFocused = useIsFocused();

  const [notifications, setNotifications] =
    useState<Notification[]>([]);

  const [filter, setFilter] =
    useState<NotificationFilter>("all");

  const [nextCursor, setNextCursor] =
    useState<string | null>(null);

  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [markingAll, setMarkingAll] = useState(false);

  const [error, setError] =
    useState<string | null>(null);

  const requestRef = useRef(authenticatedRequest);
  requestRef.current = authenticatedRequest;

  const accountRef = useRef(user?.id);
  accountRef.current = user?.id;

  const filterRef = useRef(filter);
  filterRef.current = filter;

  const requestVersion = useRef(0);
  const mountedRef = useRef(false);
  const loadingMoreRef = useRef(false);
  const markingAllRef = useRef(false);

  const pendingReadIds = useRef(
    new Set<string>()
  );

  // COMPONENT LIFECYCLE
  useEffect(() => {
    mountedRef.current = true;

    return () => {
      mountedRef.current = false;
      requestVersion.current++;
      pendingReadIds.current.clear();
    };
  }, []);

  // LOAD NOTIFICATIONS
  const loadNotifications = useCallback(
    async (
      cursor: string | null = null,
      mode:
        | "initial"
        | "refresh"
        | "silent"
        | "more" = "initial"
    ): Promise<void> => {
      if (cursor && loadingMoreRef.current) {
        return;
      }

      const version = ++requestVersion.current;

      if (mode === "initial") {
        setLoading(true);
      }

      if (mode === "refresh") {
        setRefreshing(true);
      }

      if (mode === "more") {
        loadingMoreRef.current = true;
        setLoadingMore(true);
      } else {
        loadingMoreRef.current = false;
        setLoadingMore(false);
      }

      setError(null);

      try {
        const result =
          await requestRef.current<NotificationList>(
            (token) =>
              notificationApi.listMine(
                token,
                cursor,
                filter
              )
          );

        if (
          !mountedRef.current ||
          version !== requestVersion.current
        ) {
          return;
        }

        if (cursor) {
          setNotifications((previous) =>
            mergeNotifications(
              previous,
              result.notifications
            )
          );
        } else {
          setNotifications(result.notifications);
        }

        setNextCursor(
          result.pagination.nextCursor
        );

        setHasMore(
          result.pagination.hasMore
        );

      } catch (err) {
        if (
          !mountedRef.current ||
          version !== requestVersion.current
        ) {
          return;
        }

        setError(
          err instanceof Error
            ? err.message
            : "Unable to retrieve notifications"
        );

      } finally {
        if (
          mountedRef.current &&
          version === requestVersion.current
        ) {
          loadingMoreRef.current = false;

          setLoading(false);
          setRefreshing(false);
          setLoadingMore(false);
        }
      }
    },
    [filter]
  );

  // RESET WHEN ACCOUNT CHANGES
  useEffect(() => {
    requestVersion.current++;

    loadingMoreRef.current = false;
    markingAllRef.current = false;
    pendingReadIds.current = new Set();

    setNotifications([]);
    setNextCursor(null);
    setHasMore(false);
    setLoading(true);
    setRefreshing(false);
    setLoadingMore(false);
    setMarkingAll(false);
    setError(null);
  }, [user?.id]);

  // LOAD WHEN SCREEN OPENS OR FILTER CHANGES
  useEffect(() => {
    if (!isFocused || !user?.id) {
      return;
    }

    setNotifications([]);
    setNextCursor(null);
    setHasMore(false);

    void loadNotifications(null, "initial");

    return () => {
      requestVersion.current++;
      loadingMoreRef.current = false;
    };
  }, [
    isFocused,
    user?.id,
    loadNotifications,
  ]);

  // REFRESH WHEN NOTIFICATIONS ARE INVALIDATED
  const previousRevisionRef = useRef(revision);

  useEffect(() => {
    const changed =
      previousRevisionRef.current !== revision;

    previousRevisionRef.current = revision;

    if (
      !changed ||
      !isFocused ||
      !user?.id
    ) {
      return;
    }

    void loadNotifications(null, "silent");
  }, [
    revision,
    isFocused,
    user?.id,
    loadNotifications,
  ]);

  // PULL TO REFRESH
  function handleRefresh() {
    invalidateNotifications();

    void loadNotifications(null, "refresh");
  }

  // LOAD NEXT CURSOR PAGE
  function loadMoreNotifications() {
    if (
      loading ||
      refreshing ||
      loadingMore ||
      loadingMoreRef.current ||
      !hasMore ||
      !nextCursor
    ) {
      return;
    }

    void loadNotifications(
      nextCursor,
      "more"
    );
  }

  // NAVIGATE TO RELEVANT TAB
  function navigateToNotification(
    notification: Notification
  ) {
    switch (notification.type) {
      case "NEARBY_BLOOD_REQUEST":
      case "DONATION_RESPONSE_CREATED":
      case "DONATION_RESPONSE_ACCEPTED":
      case "DONATION_RESPONSE_DECLINED":
      case "DONATION_RESPONSE_WITHDRAWN":
      case "BLOOD_REQUEST_FULFILLED":
      case "BLOOD_REQUEST_CANCELLED":
        navigation.navigate("Requests");
        break;

      case "NEW_MESSAGE":
        navigation.navigate("Messages");
        break;
    }
  }

  // MARK AS READ AND NAVIGATE
  async function handleNotificationPress(
    notification: Notification
  ): Promise<void> {
    if (
      !user?.id ||
      markingAllRef.current ||
      pendingReadIds.current.has(notification.id)
    ) {
      return;
    }

    // ALREADY-READ NOTIFICATIONS CAN STILL OPEN
    if (notification.readAt !== null) {
      navigateToNotification(notification);
      return;
    }

    const accountId = user.id;
    const pendingIds = pendingReadIds.current;

    pendingIds.add(notification.id);

    setError(null);

    try {
      const updated =
        await requestRef.current<Notification>(
          (token) =>
            notificationApi.markAsRead(
              notification.id,
              token
            )
        );

      if (
        !mountedRef.current ||
        accountRef.current !== accountId
      ) {
        return;
      }

      setNotifications((previous) =>
        previous
          .map((item) =>
            item.id === updated.id
              ? updated
              : item
          )
          .filter((item) =>
            filterRef.current === "all" ||
            item.readAt === null
          )
      );

      invalidateNotifications();

      // OPEN THE ASSOCIATED SECTION
      if (navigation.isFocused()) {
        navigateToNotification(updated);
      }

    } catch (err) {
      if (
        mountedRef.current &&
        accountRef.current === accountId
      ) {
        setError(
          err instanceof Error
            ? err.message
            : "Unable to mark notification as read"
        );
      }

    } finally {
      pendingIds.delete(notification.id);
    }
  }

  // MARK ALL NOTIFICATIONS AS READ
  async function handleMarkAll(): Promise<void> {
    if (
      !user?.id ||
      markingAllRef.current ||
      unreadCount === 0
    ) {
      return;
    }

    const accountId = user.id;

    markingAllRef.current = true;

    setMarkingAll(true);
    setError(null);

    try {
      const result =
        await requestRef.current<MarkAllNotificationsResult>(
          (token) =>
            notificationApi.markAllAsRead(token)
        );

      if (
        !mountedRef.current ||
        accountRef.current !== accountId
      ) {
        return;
      }

      setNotifications((previous) =>
        previous
          .map((notification) => ({
            ...notification,

            readAt:
              notification.readAt ??
              (
                new Date(notification.createdAt) <=
                new Date(result.readAt)
                  ? result.readAt
                  : null
              ),
          }))
          .filter((notification) =>
            filterRef.current === "all" ||
            notification.readAt === null
          )
      );

      invalidateNotifications();

    } catch (err) {
      if (
        mountedRef.current &&
        accountRef.current === accountId
      ) {
        setError(
          err instanceof Error
            ? err.message
            : "Unable to mark notifications as read"
        );
      }

    } finally {
      if (accountRef.current === accountId) {
        markingAllRef.current = false;

        if (mountedRef.current) {
          setMarkingAll(false);
        }
      }
    }
  }

  return (
    <SafeAreaView
      style={styles.container}
      edges={["top"]}
    >
      {/* HEADER */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          accessibilityRole="button"
          accessibilityLabel="Back to Home"
          onPress={() => navigation.navigate("Home")}
        >
          <Ionicons name="arrow-back" size={24} color="#111827" />
        </TouchableOpacity>
        <View style={styles.headerContent}>
          <Text style={styles.heading}>
            Notifications
          </Text>

          <Text style={styles.subtitle}>
            Stay updated with your donations
          </Text>
        </View>

        <View style={styles.headerIcon}>
          <Ionicons
            name="notifications-outline"
            size={27}
            color="#DC2626"
          />
        </View>
      </View>

      {/* UNREAD COUNT AND MARK ALL BUTTON */}
      <View style={styles.summary}>
        <Text style={styles.unreadCount}>
          {unreadCount === 0
            ? "You're all caught up"
            : `${unreadCount} unread ${
                unreadCount === 1
                  ? "notification"
                  : "notifications"
              }`}
        </Text>

        <TouchableOpacity
          disabled={
            markingAll ||
            unreadCount === 0
          }
          onPress={() => {
            void handleMarkAll();
          }}
        >
          {markingAll ? (
            <ActivityIndicator
              size="small"
              color="#DC2626"
            />
          ) : (
            <Text
              style={[
                styles.markAllText,
                unreadCount === 0 &&
                  styles.disabledText,
              ]}
            >
              Mark all as read
            </Text>
          )}
        </TouchableOpacity>
      </View>

      {/* FILTERS */}
      <View style={styles.filters}>
        <TouchableOpacity
          onPress={() => setFilter("all")}
          style={[
            styles.filterButton,
            filter === "all" &&
              styles.activeFilter,
          ]}
        >
          <Text
            style={[
              styles.filterText,
              filter === "all" &&
                styles.activeFilterText,
            ]}
          >
            All
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => setFilter("unread")}
          style={[
            styles.filterButton,
            filter === "unread" &&
              styles.activeFilter,
          ]}
        >
          <Text
            style={[
              styles.filterText,
              filter === "unread" &&
                styles.activeFilterText,
            ]}
          >
            Unread
          </Text>
        </TouchableOpacity>
      </View>

      {/* ERROR MESSAGE */}
      {error && (
        <TouchableOpacity
          style={styles.errorBox}
          onPress={handleRefresh}
        >
          <Text style={styles.errorText}>
            {error}
          </Text>

          <Text style={styles.retryText}>
            Tap to retry
          </Text>
        </TouchableOpacity>
      )}

      {/* NOTIFICATION LIST */}
      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator
            size="large"
            color="#DC2626"
          />
        </View>
      ) : (
        <FlatList
          data={notifications}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <NotificationCard
              notification={item}
              disabled={markingAll}
              onPress={(notification) => {
                void handleNotificationPress(
                  notification
                );
              }}
            />
          )}
          ItemSeparatorComponent={() => (
            <View style={styles.separator} />
          )}
          contentContainerStyle={
            notifications.length === 0
              ? styles.emptyContent
              : styles.listContent
          }
          refreshing={refreshing}
          onRefresh={handleRefresh}
          onEndReached={loadMoreNotifications}
          onEndReachedThreshold={0.3}
          showsVerticalScrollIndicator={false}

          ListHeaderComponent={
            <NotificationPreferences />
          }

          ListEmptyComponent={
            error ? undefined : (
              <View style={styles.empty}>
                <View style={styles.emptyIcon}>
                  <Ionicons
                    name={
                      filter === "unread"
                        ? "checkmark-done-outline"
                        : "notifications-off-outline"
                    }
                    size={42}
                    color="#9CA3AF"
                  />
                </View>

                <Text style={styles.emptyTitle}>
                  {filter === "unread"
                    ? "You're all caught up!"
                    : "No notifications yet"}
                </Text>

                <Text style={styles.emptyText}>
                  {filter === "unread"
                    ? "You have no unread notifications."
                    : "Updates about blood requests and donations will appear here."}
                </Text>
              </View>
            )
          }

          ListFooterComponent={
            loadingMore ? (
              <ActivityIndicator
                color="#DC2626"
                style={styles.footer}
              />
            ) : undefined
          }
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F8FAFC",
  },

  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 20,
  },

  backButton: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 8,
  },

  headerContent: {
    flex: 1,
  },

  heading: {
    fontSize: 28,
    fontWeight: "700",
    color: "#111827",
  },

  subtitle: {
    fontSize: 13,
    color: "#6B7280",
    marginTop: 4,
  },

  headerIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: "#FEE2E2",
    alignItems: "center",
    justifyContent: "center",
  },

  summary: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    marginBottom: 16,
  },

  unreadCount: {
    fontSize: 13,
    fontWeight: "600",
    color: "#DC2626",
  },

  markAllText: {
    fontSize: 13,
    fontWeight: "600",
    color: "#2563EB",
  },

  disabledText: {
    color: "#9CA3AF",
  },

  filters: {
    flexDirection: "row",
    gap: 10,
    paddingHorizontal: 20,
    paddingBottom: 16,
  },

  filterButton: {
    paddingVertical: 9,
    paddingHorizontal: 22,
    borderRadius: 20,
    backgroundColor: "#E5E7EB",
  },

  activeFilter: {
    backgroundColor: "#DC2626",
  },

  filterText: {
    fontSize: 14,
    fontWeight: "500",
    color: "#374151",
  },

  activeFilterText: {
    color: "#FFFFFF",
  },

  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },

  listContent: {
    paddingHorizontal: 16,
    paddingBottom: 20,
  },

  separator: {
    height: 10,
  },

  emptyContent: {
    flexGrow: 1,
    paddingHorizontal: 16,
    paddingBottom: 20,
  },

  empty: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 32,
    gap: 12,
  },

  emptyIcon: {
    width: 90,
    height: 90,
    borderRadius: 45,
    backgroundColor: "#E5E7EB",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 6,
  },

  emptyTitle: {
    fontSize: 20,
    fontWeight: "600",
    color: "#111827",
  },

  emptyText: {
    fontSize: 14,
    lineHeight: 21,
    color: "#6B7280",
    textAlign: "center",
  },

  footer: {
    marginVertical: 20,
  },

  errorBox: {
    marginHorizontal: 16,
    marginBottom: 12,
    padding: 12,
    borderRadius: 10,
    backgroundColor: "#FEE2E2",
  },

  errorText: {
    color: "#B91C1C",
    fontSize: 13,
    textAlign: "center",
  },

  retryText: {
    color: "#DC2626",
    fontWeight: "600",
    textAlign: "center",
    marginTop: 5,
  },
});