
import {
  useState,
  useCallback,
  useRef,
} from "react";

import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Alert,
  ActivityIndicator,
  Modal
} from "react-native";

import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "@react-navigation/native";

import { useAuth } from "../../context/AuthContext";
import { profileApi } from "../../api/profile.api";
import  Button  from "../../components/ui/Button";
import { BLOOD_GROUPS } from "../../constants/bloodGroups";
import MyDonationsScreen from "../donations/MyDonationsScreen";
import DonorSetupScreen from "./DonorSetupScreen";
import {
  LocationSharingCard
} from "../../components/donors/LocationSharingCard";
import type {
  UserProfile,
} from "../../types/profile.types";

import {
  colors,
  spacing,
  radius,
} from "../../theme";

export default function ProfileScreen() {
  const { user, logout, authenticatedRequest } =
    useAuth();

  const [profile, setProfile] =
    useState<UserProfile | null>(null);
  const [showMyDonations, setShowMyDonations] =
  useState(false);
  const [loading, setLoading] = useState(true);
  const [loggingOut, setLoggingOut] = useState(false);
  const [donorSetup, setDonorSetup] = useState(false);
  const [error, setError] = useState("");

  const requestRef = useRef(authenticatedRequest);
  requestRef.current = authenticatedRequest;

  const requestId = useRef(0);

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

  useFocusEffect(
    useCallback(() => {
      void loadProfile();

      return () => {
        requestId.current += 1;
        setDonorSetup(false);
      };
    }, [loadProfile])
  );

  const handleLogout = async () => {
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
      setLoggingOut(false);
    }
  };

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

  const bloodGroup = BLOOD_GROUPS.find(
    (group) =>
      group.value === profile?.donorProfile?.bloodGroup
  )?.label;

  return (
    <SafeAreaView
      edges={["top", "left", "right"]}
      style={styles.container}
    >
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.heading}>My Profile</Text>

        <View style={styles.header}>
          <View style={styles.avatar}>
            <Ionicons
              name="person-outline"
              size={44}
              color={colors.primary}
            />
          </View>

          <Text style={styles.name}>
            {user?.fullName}
          </Text>

          <Text style={styles.subtitle}>
            {user?.email}
          </Text>
        </View>

        {loading ? (
          <ActivityIndicator
            color={colors.primary}
          />
        ) : error ? (
          <View style={styles.card}>
            <Text style={styles.subtitle}>
              {error}
            </Text>

            <Button
              title="Try Again"
              onPress={() => void loadProfile()}
            />
          </View>
        ) : (
          <>
            <Text style={styles.sectionTitle}>
              Personal information
            </Text>

            <View style={styles.card}>
              <Text style={styles.label}>
                Phone number
              </Text>

              <Text style={styles.value}>
                {profile?.profile?.phone ?? "Not set"}
              </Text>

              <View style={styles.divider} />

              <Text style={styles.label}>City</Text>

              <Text style={styles.value}>
                {profile?.profile?.city ?? "Not set"}
              </Text>
            </View>

            <Text style={styles.sectionTitle}>
              Donation profile
            </Text>

            <View style={styles.card}>
              {profile?.donorProfile ? (
                <>
                  <Text style={styles.label}>
                    Blood group
                  </Text>

                  <Text style={styles.bloodGroup}>
                    {bloodGroup}
                  </Text>

                  <View style={styles.divider} />

                  <Text style={styles.label}>
                    Availability
                  </Text>

                  <Text style={styles.value}>
                    {profile.donorProfile.isAvailable
                      ? "Available"
                      : "Unavailable"}
                  </Text>

                  <View style={styles.divider} />

                  <Text style={styles.label}>
                    Last donation
                  </Text>

                  <Text style={styles.value}>
                    {profile.donorProfile.lastDonationAt
                      ?.slice(0, 10) ?? "Not provided"}
                  </Text>
                </>
              ) : (
                <>
                  <Text style={styles.subtitle}>
                    You haven't registered as a donor.
                    Join our community and help save lives.
                  </Text>

                  <Button
                    title="Become a donor"
                    onPress={() => setDonorSetup(true)}
                  />
                </>
              )}
            </View>
             {profile?.donorProfile && (
              <LocationSharingCard />
            )}
          </>
        )}

        <Button
          title="My Donations"
          variant="outline"
          onPress={() => setShowMyDonations(true)}
        />
        <Button
          title="Sign Out"
          variant="outline"
          loading={loggingOut}
          disabled={loggingOut}
          onPress={() => {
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
          }}
        />

        <Text style={styles.footer}>
          BloodLink v2
        </Text>
      </ScrollView>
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
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },

  content: {
    padding: spacing.lg,
    gap: spacing.lg,
  },

  heading: {
    fontSize: 25,
    fontWeight: "700",
    color: colors.text,
  },

  header: {
    alignItems: "center",
    gap: spacing.sm,
    paddingVertical: spacing.md,
  },

  avatar: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: colors.primaryLight,
    justifyContent: "center",
    alignItems: "center",
  },

  name: {
    color: colors.text,
    fontSize: 23,
    fontWeight: "700",
  },

  subtitle: {
    color: colors.textSecondary,
    fontSize: 14,
    lineHeight: 21,
  },

  sectionTitle: {
    fontSize: 17,
    fontWeight: "600",
    color: colors.text,
  },

  card: {
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    gap: spacing.sm,
  },

  label: {
    color: colors.textSecondary,
    fontSize: 13,
  },

  value: {
    color: colors.text,
    fontSize: 16,
    fontWeight: "500",
  },

  divider: {
    height: 1,
    backgroundColor: colors.border,
    marginVertical: spacing.sm,
  },

  bloodGroup: {
    color: colors.primary,
    fontSize: 28,
    fontWeight: "700",
  },

  footer: {
    textAlign: "center",
    color: colors.textMuted,
    fontSize: 12,
  },
});
