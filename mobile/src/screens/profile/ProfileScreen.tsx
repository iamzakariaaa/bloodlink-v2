import {
  useState,
  useCallback,
  useRef,
} from "react";

import type { ComponentProps } from "react";

import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Alert,
  ActivityIndicator,
  Modal,
  Pressable,
} from "react-native";

import {
  SafeAreaView,
} from "react-native-safe-area-context";

import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "@react-navigation/native";

import { useAuth } from "../../context/AuthContext";
import { profileApi } from "../../api/profile.api";

import Button from "../../components/ui/Button";

import { BLOOD_GROUPS } from "../../constants/bloodGroups";

import MyDonationsScreen from "../donations/MyDonationsScreen";
import DonorSetupScreen from "./DonorSetupScreen";

import {
  LocationSharingCard,
} from "../../components/donors/LocationSharingCard";

import type {
  UserProfile,
} from "../../types/profile.types";

import {
  colors,
  spacing,
  radius,
} from "../../theme";

type IconName =
  ComponentProps<typeof Ionicons>["name"];

interface MenuItemProps {
  icon: IconName;
  title: string;
  onPress: () => void;
  destructive?: boolean;
  loading?: boolean;
  disabled?: boolean;
  showChevron?: boolean;
}

// REUSABLE PROFILE MENU ROW
function ProfileMenuItem({
  icon,
  title,
  onPress,
  destructive = false,
  loading = false,
  disabled = false,
  showChevron = true,
}: MenuItemProps) {
  const foreground = destructive
    ? colors.error
    : colors.text;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityState={{
        disabled: disabled || loading,
        busy: loading,
      }}
      disabled={disabled || loading}
      onPress={onPress}
      style={({ pressed }) => [
        styles.menuItem,
        pressed && styles.pressed,
        (disabled || loading) &&
          styles.disabled,
      ]}
    >
      <View style={styles.menuIcon}>
        <Ionicons
          name={icon}
          size={20}
          color={colors.primary}
        />
      </View>

      <Text
        style={[
          styles.menuTitle,
          { color: foreground },
        ]}
      >
        {title}
      </Text>

      {loading ? (
        <ActivityIndicator
          size="small"
          color={colors.primary}
        />
      ) : showChevron ? (
        <Ionicons
          name="chevron-forward"
          size={17}
          color={colors.textMuted}
        />
      ) : null}
    </Pressable>
  );
}

// PROFILE SCREEN
export default function ProfileScreen() {
  const {
    user,
    logout,
    authenticatedRequest,
  } = useAuth();

  const [profile, setProfile] =
    useState<UserProfile | null>(null);

  const [showMyDonations, setShowMyDonations] =
    useState(false);

  const [showLocationSharing, setShowLocationSharing] =
    useState(false);

  const [loading, setLoading] =
    useState(true);

  const [loggingOut, setLoggingOut] =
    useState(false);

  const [donorSetup, setDonorSetup] =
    useState(false);

  const [error, setError] =
    useState("");

  const requestRef =
    useRef(authenticatedRequest);

  requestRef.current = authenticatedRequest;

  const requestId = useRef(0);

  const logoutLock = useRef(false);

  // LOAD PROFILE
  const loadProfile = useCallback(async () => {
    const id = ++requestId.current;

    setLoading(true);
    setError("");

    try {
      const data = await requestRef.current(
        (token) => profileApi.getMe(token)
      );

      if (id === requestId.current) {
        setProfile(data);
      }
    } catch (err) {
      if (id === requestId.current) {
        setError(
          err instanceof Error
            ? err.message
            : "Unable to load your profile"
        );
      }
    } finally {
      if (id === requestId.current) {
        setLoading(false);
      }
    }
  }, []);

  // REFRESH PROFILE WHEN SCREEN RECEIVES FOCUS
  useFocusEffect(
    useCallback(() => {
      void loadProfile();

      return () => {
        requestId.current += 1;

        setDonorSetup(false);
        setShowLocationSharing(false);
        setShowMyDonations(false);
      };
    }, [loadProfile])
  );

  // LOGOUT
  const handleLogout = async () => {
    if (logoutLock.current) return;

    logoutLock.current = true;
    setLoggingOut(true);

    try {
      await logout();
    } catch (err) {
      Alert.alert(
        "Unable to sign out",
        err instanceof Error
          ? err.message
          : "Please try again"
      );
    } finally {
      logoutLock.current = false;
      setLoggingOut(false);
    }
  };

  const confirmLogout = () => {
    if (logoutLock.current) return;

    Alert.alert(
      "Sign out",
      "Are you sure you want to sign out?",
      [
        {
          text: "Cancel",
          style: "cancel",
        },
        {
          text: "Sign Out",
          style: "destructive",
          onPress: () => void handleLogout(),
        },
      ]
    );
  };

  // DONOR REGISTRATION
  if (donorSetup) {
    return (
      <DonorSetupScreen
        onComplete={() => {
          setDonorSetup(false);
          void loadProfile();
        }}
        onSkip={() => setDonorSetup(false)}
      />
    );
  }

  const donor = profile?.donorProfile;

  const bloodGroup = BLOOD_GROUPS.find(
    (group) => group.value === donor?.bloodGroup
  )?.label;

  return (
    <SafeAreaView
      edges={["top", "left", "right"]}
      style={styles.container}
    >
      {/* SCREEN TITLE */}
      <View style={styles.screenHeader}>
        <Text style={styles.heading}>
          My Profile
        </Text>
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* ACCOUNT IDENTITY */}
        <View style={styles.identity}>
          <View style={styles.avatar}>
            <Ionicons
              name="person-outline"
              size={30}
              color={colors.primary}
            />
          </View>

          <View style={styles.identityContent}>
            <Text
              style={styles.name}
              numberOfLines={2}
            >
              {user?.fullName}
            </Text>

            <Text
              style={styles.email}
              numberOfLines={2}
            >
              {user?.email}
            </Text>

            <Text style={styles.membership}>
              BloodLink member
            </Text>
          </View>
        </View>

        {/* LOADING STATE */}
        {loading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator
              size="small"
              color={colors.primary}
            />

            <Text style={styles.caption}>
              Loading your profile...
            </Text>
          </View>
        ) : error ? (
          /* ERROR STATE */
          <View style={styles.card}>
            <View style={styles.errorHeader}>
              <Ionicons
                name="alert-circle-outline"
                size={23}
                color={colors.error}
              />

              <Text style={styles.errorTitle}>
                Unable to load profile
              </Text>
            </View>

            <Text style={styles.caption}>
              {error}
            </Text>

            <Button
              title="Try Again"
              onPress={() => void loadProfile()}
            />
          </View>
        ) : (
          <>
            {/* DONOR SUMMARY */}
            {donor ? (
              <View style={styles.donorCard}>
                <View style={styles.donorSummary}>
                  <View style={styles.donorColumn}>
                    <Text style={styles.label}>
                      Blood group
                    </Text>

                    <View style={styles.bloodGroupRow}>
                      <Ionicons
                        name="water"
                        size={25}
                        color={colors.primary}
                      />

                      <Text style={styles.bloodGroup}>
                        {bloodGroup ?? "—"}
                      </Text>
                    </View>
                  </View>

                  <View
                    style={styles.verticalDivider}
                  />

                  <View style={styles.donorColumn}>
                    <Text style={styles.label}>
                      Donor status
                    </Text>

                    <View style={styles.statusRow}>
                      <View
                        style={[
                          styles.statusDot,
                          {
                            backgroundColor:
                              donor.isAvailable
                                ? colors.success
                                : colors.textMuted,
                          },
                        ]}
                      />

                      <Text
                        style={[
                          styles.statusText,
                          {
                            color: donor.isAvailable
                              ? colors.success
                              : colors.textSecondary,
                          },
                        ]}
                      >
                        {donor.isAvailable
                          ? "Available"
                          : "Unavailable"}
                      </Text>
                    </View>
                  </View>
                </View>

                <View style={styles.donorDivider} />

                <View style={styles.informationRow}>
                  <Text style={styles.label}>
                    Last donation
                  </Text>

                  <Text style={styles.value}>
                    {donor.lastDonationAt
                      ?.slice(0, 10) ??
                      "Not provided"}
                  </Text>
                </View>
              </View>
            ) : (
              /* NON-DONOR ACCOUNT */
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Become a donor"
                onPress={() => setDonorSetup(true)}
                style={({ pressed }) => [
                  styles.becomeDonorCard,
                  pressed && styles.pressed,
                ]}
              >
                <View style={styles.becomeDonorIcon}>
                  <Ionicons
                    name="heart-outline"
                    size={27}
                    color={colors.primary}
                  />
                </View>

                <View style={styles.flexContent}>
                  <Text style={styles.becomeDonorTitle}>
                    Become a donor
                  </Text>

                  <Text style={styles.caption}>
                    Join our community and help save lives.
                  </Text>
                </View>

                <Ionicons
                  name="chevron-forward"
                  size={20}
                  color={colors.primary}
                />
              </Pressable>
            )}

            {/* PERSONAL INFORMATION */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>
                PERSONAL INFORMATION
              </Text>

              <View style={styles.informationCard}>
                <View style={styles.personalRow}>
                  <Ionicons
                    name="call-outline"
                    size={19}
                    color={colors.textSecondary}
                  />

                  <Text style={styles.personalLabel}>
                    Phone
                  </Text>

                  <Text
                    style={styles.personalValue}
                    selectable
                  >
                    {profile?.profile?.phone ??
                      "Not set"}
                  </Text>
                </View>

                <View style={styles.divider} />

                <View style={styles.personalRow}>
                  <Ionicons
                    name="location-outline"
                    size={20}
                    color={colors.textSecondary}
                  />

                  <Text style={styles.personalLabel}>
                    City
                  </Text>

                  <Text style={styles.personalValue}>
                    {profile?.profile?.city ??
                      "Not set"}
                  </Text>
                </View>
              </View>
            </View>
          </>
        )}

        {/* DONOR AND ACCOUNT MENU */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            DONOR & ACCOUNT
          </Text>

          <View style={styles.menuCard}>
            {!loading && !error && donor && (
              <>
                <ProfileMenuItem
                  icon="location-outline"
                  title="Location sharing"
                  onPress={() =>
                    setShowLocationSharing(true)
                  }
                />

                <View style={styles.menuDivider} />
              </>
            )}

            <ProfileMenuItem
              icon="heart-outline"
              title="My donations"
              onPress={() =>
                setShowMyDonations(true)
              }
            />

            <View style={styles.menuDivider} />

            <ProfileMenuItem
              icon="log-out-outline"
              title="Sign out"
              destructive
              loading={loggingOut}
              disabled={loggingOut}
              showChevron={false}
              onPress={confirmLogout}
            />
          </View>
        </View>

        <Text style={styles.footer}>
          BloodLink v2
        </Text>
      </ScrollView>

      {/* MY DONATIONS MODAL */}
      <Modal
        visible={showMyDonations}
        animationType="slide"
        presentationStyle="fullScreen"
        onRequestClose={() =>
          setShowMyDonations(false)
        }
      >
        {showMyDonations && (
          <MyDonationsScreen
            onClose={() =>
              setShowMyDonations(false)
            }
          />
        )}
      </Modal>

      {/* LOCATION SHARING MODAL */}
      <Modal
        visible={showLocationSharing}
        animationType="slide"
        presentationStyle="fullScreen"
        onRequestClose={() =>
          setShowLocationSharing(false)
        }
      >
        {showLocationSharing && (
          <SafeAreaView
            style={styles.modalContainer}
          >
            <View style={styles.modalHeader}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Back to profile"
                onPress={() =>
                  setShowLocationSharing(false)
                }
                style={styles.backButton}
              >
                <Ionicons
                  name="arrow-back"
                  size={24}
                  color={colors.text}
                />
              </Pressable>

              <Text style={styles.modalTitle}>
                Location sharing
              </Text>
            </View>

            <ScrollView
              contentContainerStyle={
                styles.modalContent
              }
              showsVerticalScrollIndicator={false}
            >
              <LocationSharingCard />
            </ScrollView>
          </SafeAreaView>
        )}
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },

  screenHeader: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
  },

  heading: {
    fontSize: 26,
    fontWeight: "700",
    color: colors.text,
  },

  content: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.lg,
    gap: spacing.md,
  },

  identity: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    paddingVertical: spacing.sm,
  },

  avatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.primaryLight,
    alignItems: "center",
    justifyContent: "center",
  },

  identityContent: {
    flex: 1,
    gap: 3,
  },

  name: {
    fontSize: 21,
    fontWeight: "700",
    color: colors.text,
  },

  email: {
    fontSize: 13,
    color: colors.textSecondary,
  },

  membership: {
    fontSize: 12,
    color: colors.textMuted,
  },

  donorCard: {
    padding: 14,
    borderRadius: radius.lg,
    backgroundColor: colors.primaryLight,
    gap: 12,
  },

  donorSummary: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
  },

  donorColumn: {
    flex: 1,
    gap: 7,
  },

  bloodGroupRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },

  bloodGroup: {
    fontSize: 28,
    fontWeight: "700",
    color: colors.primary,
  },

  label: {
    fontSize: 12,
    color: colors.textSecondary,
  },

  value: {
    fontSize: 13,
    fontWeight: "500",
    color: colors.text,
    flexShrink: 1,
    textAlign: "right",
  },

  verticalDivider: {
    width: 1,
    alignSelf: "stretch",
    backgroundColor: "#FECACA",
  },

  donorDivider: {
    height: 1,
    backgroundColor: "#FECACA",
  },

  statusRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    minHeight: 32,
  },

  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },

  statusText: {
    flexShrink: 1,
    fontSize: 14,
    fontWeight: "600",
  },

  informationRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.sm,
  },

  section: {
    gap: spacing.sm,
  },

  sectionTitle: {
    fontSize: 11,
    fontWeight: "600",
    letterSpacing: 0.8,
    color: colors.textSecondary,
  },

  informationCard: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    backgroundColor: colors.background,
    paddingHorizontal: 14,
  },

  personalRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    minHeight: 49,
    paddingVertical: 10,
  },

  personalLabel: {
    fontSize: 13,
    color: colors.textSecondary,
  },

  personalValue: {
    flex: 1,
    fontSize: 13,
    fontWeight: "500",
    color: colors.text,
    textAlign: "right",
  },

  divider: {
    height: 1,
    backgroundColor: colors.border,
  },

  menuCard: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    backgroundColor: colors.background,
    overflow: "hidden",
  },

  menuItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 9,
    minHeight: 52,
    gap: 12,
  },

  menuIcon: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: colors.primaryLight,
    alignItems: "center",
    justifyContent: "center",
  },

  menuTitle: {
    flex: 1,
    fontSize: 14,
    fontWeight: "500",
  },

  menuDivider: {
    height: 1,
    marginLeft: 58,
    backgroundColor: colors.border,
  },

  becomeDonorCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 14,
    borderRadius: radius.lg,
    backgroundColor: colors.primaryLight,
  },

  becomeDonorIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.background,
    alignItems: "center",
    justifyContent: "center",
  },

  flexContent: {
    flex: 1,
    gap: 4,
  },

  becomeDonorTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: colors.primary,
  },

  caption: {
    fontSize: 12,
    lineHeight: 18,
    color: colors.textSecondary,
  },

  card: {
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    gap: spacing.sm,
  },

  errorHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },

  errorTitle: {
    flex: 1,
    fontSize: 14,
    fontWeight: "600",
    color: colors.error,
  },

  loadingContainer: {
    alignItems: "center",
    paddingVertical: spacing.lg,
    gap: spacing.sm,
  },

  pressed: {
    opacity: 0.65,
  },

  disabled: {
    opacity: 0.5,
  },

  footer: {
    fontSize: 11,
    textAlign: "center",
    color: colors.textMuted,
    paddingTop: spacing.xs,
  },

  modalContainer: {
    flex: 1,
    backgroundColor: colors.background,
  },

  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    gap: spacing.sm,
  },

  backButton: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
  },

  modalTitle: {
    flex: 1,
    fontSize: 20,
    fontWeight: "700",
    color: colors.text,
  },

  modalContent: {
    padding: spacing.lg,
    paddingBottom: spacing.xl,
  },
});
