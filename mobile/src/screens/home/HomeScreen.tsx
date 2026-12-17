
import {
  useState,
  useCallback,
  useRef,
} from "react";

import {
  View,
  Text,
  ScrollView,
  Pressable,
  Switch,
  RefreshControl,
  ActivityIndicator,
  Alert,
  Modal,
} from "react-native";

import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "@react-navigation/native";

import type {
  BottomTabScreenProps,
} from "@react-navigation/bottom-tabs";

import { useAuth } from "../../context/AuthContext";
import {
  useNotifications,
} from "../../context/NotificationContext";

import { profileApi } from "../../api/profile.api";
import { bloodRequestApi } from "../../api/bloodRequest.api";

import { EmptyState } from "../../components/ui/EmptyState";
import BloodRequestCard from "../../components/requests/BloodRequestCard";

import RequestDetailsScreen from "../requests/RequestDetailsScreen";
import RequestFormScreen from "../requests/RequestFormScreen";
import FindDonorsScreen from "../donors/FindDonorsScreen";

import { BLOOD_GROUPS } from "../../constants/bloodGroups";

import type {
  UserProfile,
} from "../../types/profile.types";

import type {
  BloodRequest,
} from "../../types/bloodRequest.types";

import type {
  MainTabParamList,
} from "../../navigation/navigation.types";

import { colors } from "../../theme";
import { styles } from "./home.styles";

type Props = BottomTabScreenProps<
  MainTabParamList,
  "Home"
>;

export default function HomeScreen({
  navigation,
}: Props) {
  const {
    user,
    authenticatedRequest,
  } = useAuth();

  const {
    unreadCount: notificationUnreadCount,
  } = useNotifications();

  // PERSONAL AND DONOR PROFILE STATE
  const [profile, setProfile] =
    useState<UserProfile | null>(null);

  const [loading, setLoading] =
    useState(true);

  const [refreshing, setRefreshing] =
    useState(false);

  const [updating, setUpdating] =
    useState(false);

  const [error, setError] =
    useState("");

  // PRIORITY BLOOD REQUESTS STATE
  const [recentRequests, setRecentRequests] =
    useState<BloodRequest[]>([]);

  const [recentLoading, setRecentLoading] =
    useState(true);

  const [recentError, setRecentError] =
    useState("");

  // MODAL STATE
  const [showFindDonors, setShowFindDonors] =
    useState(false);

  const [showCreateRequest, setShowCreateRequest] =
    useState(false);

  const [selectedRequestId, setSelectedRequestId] =
    useState<string | null>(null);

  const [editingRequest, setEditingRequest] =
    useState<BloodRequest | null>(null);

  // REFERENCES AND REQUEST PROTECTION
  const requestRef =
    useRef(authenticatedRequest);

  requestRef.current = authenticatedRequest;

  const profileRequestId = useRef(0);
  const recentRequestId = useRef(0);
  const availabilityLock = useRef(false);

  // LOAD PERSONAL AND DONOR PROFILES
  const loadProfile = useCallback(async () => {
    const id = ++profileRequestId.current;

    setLoading(true);
    setError("");

    try {
      const data = await requestRef.current(
        (token) => profileApi.getMe(token)
      );

      if (id === profileRequestId.current) {
        setProfile(data);
      }
    } catch (err) {
      if (id === profileRequestId.current) {
        setError(
          err instanceof Error
            ? err.message
            : "Unable to load your profile"
        );
      }
    } finally {
      if (id === profileRequestId.current) {
        setLoading(false);
      }
    }
  }, []);

  // LOAD THE THREE HIGHEST-PRIORITY OPEN REQUESTS
  const loadRecentRequests = useCallback(async () => {
    const id = ++recentRequestId.current;

    setRecentLoading(true);
    setRecentError("");

    try {
      const result = await requestRef.current(
        (token) =>
          bloodRequestApi.list(
            {
              page: 1,
              limit: 3,
            },
            token
          )
      );

      if (id === recentRequestId.current) {
        setRecentRequests(result.requests);
      }
    } catch (err) {
      if (id === recentRequestId.current) {
        setRecentError(
          err instanceof Error
            ? err.message
            : "Unable to load blood requests"
        );
      }
    } finally {
      if (id === recentRequestId.current) {
        setRecentLoading(false);
      }
    }
  }, []);

  // REFRESH DASHBOARD WHEN HOME RECEIVES FOCUS
  useFocusEffect(
    useCallback(() => {
      void loadProfile();
      void loadRecentRequests();

      return () => {
        profileRequestId.current += 1;
        recentRequestId.current += 1;
      };
    }, [
      loadProfile,
      loadRecentRequests,
    ])
  );

  // PULL TO REFRESH
  const handleRefresh = async () => {
    if (availabilityLock.current) {
      return;
    }

    setRefreshing(true);

    try {
      await Promise.all([
        loadProfile(),
        loadRecentRequests(),
      ]);
    } finally {
      setRefreshing(false);
    }
  };

  // UPDATE DONOR AVAILABILITY
  const toggleAvailability = async (
    isAvailable: boolean
  ) => {
    if (
      !profile?.donorProfile ||
      availabilityLock.current
    ) {
      return;
    }

    availabilityLock.current = true;
    setUpdating(true);

    // Prevent an older profile response from
    // overwriting the updated availability.
    profileRequestId.current += 1;

    try {
      const result = await authenticatedRequest(
        (token) =>
          profileApi.updateAvailability(
            isAvailable,
            token
          )
      );

      setProfile((current) => {
        if (!current?.donorProfile) {
          return current;
        }

        return {
          ...current,
          donorProfile: {
            ...current.donorProfile,
            isAvailable: result.isAvailable,
          },
        };
      });
    } catch (err) {
      Alert.alert(
        "Unable to update availability",
        err instanceof Error
          ? err.message
          : "Please try again"
      );
    } finally {
      availabilityLock.current = false;

      setUpdating(false);
      setLoading(false);
    }
  };

  // CLOSE REQUEST DETAILS AND EDITING MODAL
  const closeRequestModal = () => {
    setEditingRequest(null);
    setSelectedRequestId(null);
  };

  // HANDLE SUCCESSFUL REQUEST EDITING
  const handleRequestUpdated = (
    request: BloodRequest
  ) => {
    setEditingRequest(null);
    setSelectedRequestId(request.id);

    void loadRecentRequests();
  };

  // HANDLE SUCCESSFUL REQUEST CREATION
  const handleRequestCreated = () => {
    setShowCreateRequest(false);

    void loadRecentRequests();
  };

  // DERIVED PROFILE INFORMATION
  const firstName =
    user?.fullName.trim().split(/\s+/)[0] ||
    "there";

  const donor = profile?.donorProfile;

  const bloodGroup = BLOOD_GROUPS.find(
    (group) =>
      group.value === donor?.bloodGroup
  )?.label;

  return (
    <SafeAreaView
      style={styles.container}
      edges={["top", "left", "right"]}
    >
      {/* HEADER */}
      <View style={styles.header}>
        <View style={styles.brand}>
          <Ionicons
            name="water"
            size={29}
            color={colors.primary}
          />

          <Text style={styles.brandText}>
            BloodLink
          </Text>
        </View>

        <View style={styles.headerActions}>
          {/* NOTIFICATIONS */}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={
              notificationUnreadCount > 0
                ? `Open notifications, ${notificationUnreadCount} unread`
                : "Open notifications"
            }
            onPress={() =>
              navigation.navigate("Notifications")
            }
            style={({ pressed }) => [
              styles.notificationButton,
              pressed && styles.pressed,
            ]}
          >
            <Ionicons
              name="notifications-outline"
              size={23}
              color={colors.primary}
            />

            {notificationUnreadCount > 0 && (
              <View style={styles.notificationBadge}>
                <Text style={styles.notificationBadgeText}>
                  {notificationUnreadCount > 99
                    ? "99+"
                    : notificationUnreadCount}
                </Text>
              </View>
            )}
          </Pressable>

          {/* PROFILE */}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Open my profile"
            onPress={() =>
              navigation.navigate("Profile")
            }
            style={({ pressed }) => [
              styles.avatar,
              pressed && styles.pressed,
            ]}
          >
            <Ionicons
              name="person-outline"
              size={21}
              color={colors.primary}
            />
          </Pressable>
        </View>
      </View>

      {/* DASHBOARD CONTENT */}
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            colors={[colors.primary]}
            tintColor={colors.primary}
          />
        }
      >
        {/* GREETING */}
        <View style={styles.greeting}>
          <Text style={styles.greetingTitle}>
            Hello, {firstName}! 👋
          </Text>

          <Text style={styles.subtitle}>
            Together, we can save lives.
          </Text>
        </View>

        {/* COMPACT HERO BANNER */}
        <View style={styles.hero}>
          <View style={styles.heroCircle} />

          <View style={styles.heroContent}>
            <Text style={styles.heroTitle}>
              Every drop counts.
            </Text>

            <Text style={styles.heroDescription}>
              Help someone in need today.
            </Text>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Browse blood requests"
              style={({ pressed }) => [
                styles.heroButton,
                pressed && styles.pressed,
              ]}
              onPress={() =>
                navigation.navigate("Requests")
              }
            >
              <Text style={styles.heroButtonText}>
                Blood requests
              </Text>

              <Ionicons
                name="arrow-forward"
                size={15}
                color={colors.primary}
              />
            </Pressable>
          </View>

          <View style={styles.heroIcon}>
            <Ionicons
              name="water"
              size={60}
              color={colors.white}
            />
          </View>
        </View>

        {/* DONOR AVAILABILITY */}
        {error ? (
          <View style={styles.statusCard}>
            <View style={styles.statusContent}>
              <Text style={styles.statusTitle}>
                Unable to load donor status
              </Text>

              <Text style={styles.subtitle}>
                {error}
              </Text>

              <Pressable
                accessibilityRole="button"
                onPress={() => void loadProfile()}
              >
                <Text style={styles.link}>
                  Try again
                </Text>
              </Pressable>
            </View>
          </View>
        ) : loading ? (
          <ActivityIndicator
            color={colors.primary}
            size="small"
          />
        ) : donor ? (
          <View style={styles.statusCard}>
            <View style={styles.bloodGroupBadge}>
              <Text style={styles.bloodGroupText}>
                {bloodGroup ?? "—"}
              </Text>
            </View>

            <View style={styles.statusContent}>
              <Text style={styles.statusTitle}>
                Donor availability
              </Text>

              <Text
                style={[
                  styles.statusDescription,
                  {
                    color: donor.isAvailable
                      ? colors.success
                      : colors.textSecondary,
                  },
                ]}
              >
                {donor.isAvailable
                  ? "Available to donate"
                  : "Currently unavailable"}
              </Text>
            </View>

            <Switch
              accessibilityLabel="Donor availability"
              value={donor.isAvailable}
              disabled={updating || refreshing}
              onValueChange={toggleAvailability}
              trackColor={{
                false: colors.border,
                true: colors.primary,
              }}
              thumbColor={colors.white}
            />
          </View>
        ) : (
          /* NON-DONOR ACCOUNT */
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Become a donor"
            style={({ pressed }) => [
              styles.statusCard,
              pressed && styles.pressed,
            ]}
            onPress={() =>
              navigation.navigate("Profile")
            }
          >
            <View style={styles.actionIcon}>
              <Ionicons
                name="heart-outline"
                color={colors.primary}
                size={23}
              />
            </View>

            <View style={styles.statusContent}>
              <Text style={styles.statusTitle}>
                Become a donor
              </Text>

              <Text style={styles.statusDescription}>
                Make a difference. Save a life.
              </Text>
            </View>

            <Ionicons
              name="chevron-forward"
              size={19}
              color={colors.textMuted}
            />
          </Pressable>
        )}

        {/* QUICK ACTIONS */}
        <View style={styles.actionGrid}>
          {/* FIND DONORS */}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Find compatible donors"
            onPress={() =>
              setShowFindDonors(true)
            }
            style={({ pressed }) => [
              styles.actionCard,
              pressed && styles.pressed,
            ]}
          >
            <View style={styles.actionIcon}>
              <Ionicons
                name="people-outline"
                size={23}
                color={colors.primary}
              />
            </View>

            <Text style={styles.actionTitle}>
              Find donors
            </Text>
          </Pressable>

          {/* CREATE BLOOD REQUEST */}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Create a blood request"
            onPress={() =>
              setShowCreateRequest(true)
            }
            style={({ pressed }) => [
              styles.actionCard,
              pressed && styles.pressed,
            ]}
          >
            <View style={styles.actionIcon}>
              <Ionicons
                name="add-circle-outline"
                size={23}
                color={colors.primary}
              />
            </View>

            <Text style={styles.actionTitle}>
              Request blood
            </Text>
          </Pressable>
        </View>

        {/* PRIORITY REQUESTS HEADER */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>
            Priority requests
          </Text>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="View all blood requests"
            hitSlop={8}
            onPress={() =>
              navigation.navigate("Requests")
            }
          >
            <Text style={styles.link}>
              View all →
            </Text>
          </Pressable>
        </View>

        {/* PRIORITY REQUESTS LIST */}
        {recentLoading ? (
          <ActivityIndicator
            color={colors.primary}
            size="small"
          />
        ) : recentError ? (
          <View style={styles.emptyCard}>
            <EmptyState
              icon="alert-circle-outline"
              title="Unable to load requests"
              description={recentError}
            />

            <Pressable
              accessibilityRole="button"
              onPress={() =>
                void loadRecentRequests()
              }
              style={{
                padding: 16,
                alignItems: "center",
              }}
            >
              <Text style={styles.link}>
                Try again
              </Text>
            </Pressable>
          </View>
        ) : recentRequests.length === 0 ? (
          <View style={styles.emptyCard}>
            <EmptyState
              icon="clipboard-outline"
              title="No open requests"
              description="New blood requests will appear here."
            />
          </View>
        ) : (
          recentRequests.map((request) => (
            <BloodRequestCard
              key={request.id}
              request={request}
              onPress={() =>
                setSelectedRequestId(request.id)
              }
            />
          ))
        )}
      </ScrollView>

      {/* REQUEST DETAILS AND EDITING MODAL */}
      <Modal
        visible={selectedRequestId !== null}
        animationType="slide"
        presentationStyle="fullScreen"
        onRequestClose={() => {
          if (editingRequest) {
            setEditingRequest(null);
          } else {
            closeRequestModal();
          }
        }}
      >
        {editingRequest ? (
          <RequestFormScreen
            key={editingRequest.id}
            request={editingRequest}
            onClose={() =>
              setEditingRequest(null)
            }
            onSuccess={handleRequestUpdated}
          />
        ) : selectedRequestId ? (
          <RequestDetailsScreen
            key={selectedRequestId}
            requestId={selectedRequestId}
            onClose={closeRequestModal}
            onEdit={setEditingRequest}
            onChanged={() =>
              void loadRecentRequests()
            }
          />
        ) : null}
      </Modal>

      {/* FIND DONORS MODAL */}
      <Modal
        visible={showFindDonors}
        animationType="slide"
        presentationStyle="fullScreen"
        onRequestClose={() =>
          setShowFindDonors(false)
        }
      >
        {showFindDonors && (
          <FindDonorsScreen
            onClose={() =>
              setShowFindDonors(false)
            }
          />
        )}
      </Modal>

      {/* CREATE BLOOD REQUEST MODAL */}
      <Modal
        visible={showCreateRequest}
        animationType="slide"
        presentationStyle="fullScreen"
        onRequestClose={() =>
          setShowCreateRequest(false)
        }
      >
        {showCreateRequest && (
          <RequestFormScreen
            onClose={() =>
              setShowCreateRequest(false)
            }
            onSuccess={handleRequestCreated}
          />
        )}
      </Modal>
    </SafeAreaView>
  );
}
