
import { useState, useCallback, useRef } from "react";

import {
  View,
  Text,
  ScrollView,
  Pressable,
  Switch,
  RefreshControl,
  ActivityIndicator,
  Alert,
  Image,
} from "react-native";

import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";

import { useFocusEffect } from "@react-navigation/native";

import type {
  BottomTabScreenProps,
} from "@react-navigation/bottom-tabs";

import type { ComponentProps } from "react";

import { useAuth } from "../../context/AuthContext";
import { profileApi } from "../../api/profile.api";
import { EmptyState } from "../../components/ui/EmptyState";
import { BLOOD_GROUPS } from "../../constants/bloodGroups";

import type {
  UserProfile,
} from "../../types/profile.types";

import type {
  MainTabParamList,
} from "../../navigation/navigation.types";

import { colors } from "../../theme";
import { styles } from "./home.styles";

type Props = BottomTabScreenProps<
  MainTabParamList,
  "Home"
>;

type QuickAction = {
  title: string;
  description: string;
  icon: ComponentProps<typeof Ionicons>["name"];
  screen: keyof MainTabParamList;
};

const quickActions: QuickAction[] = [
  {
    title: "Find donors",
    description: "Discover nearby donors",
    icon: "people-outline",
    screen: "Map",
  },
  {
    title: "Blood requests",
    description: "Help someone in need",
    icon: "water-outline",
    screen: "Requests",
  },
  {
    title: "Messages",
    description: "Stay connected",
    icon: "chatbubbles-outline",
    screen: "Messages",
  },
  {
    title: "My profile",
    description: "Manage your information",
    icon: "person-outline",
    screen: "Profile",
  },
];

export default function HomeScreen({
  navigation,
}: Props) {
  const { user, authenticatedRequest } = useAuth();

  const [profile, setProfile] =
    useState<UserProfile | null>(null);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [error, setError] = useState("");

  const requestRef = useRef(authenticatedRequest);
  requestRef.current = authenticatedRequest;

  const requestId = useRef(0);
  const availabilityLock = useRef(false);

  const loadProfile = useCallback(
    async (pullToRefresh = false) => {
      const id = ++requestId.current;

      if (pullToRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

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
          setRefreshing(false);
        }
      }
    },
    []
  );

  useFocusEffect(
    useCallback(() => {
      void loadProfile();

      return () => {
        requestId.current += 1;
      };
    }, [loadProfile])
  );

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

    try {
      const result = await authenticatedRequest(
        (token) =>
          profileApi.updateAvailability(
            isAvailable,
            token
          )
      );

      setProfile((current) => {
        if (!current?.donorProfile) return current;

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
    }
  };

  const firstName =
    user?.fullName.trim().split(/\s+/)[0] ?? "there";

  const donor = profile?.donorProfile;

  const bloodGroup = BLOOD_GROUPS.find(
    (group) => group.value === donor?.bloodGroup
  )?.label;

  return (
    <SafeAreaView
      style={styles.container}
      edges={["top", "left", "right"]}
    >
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

        <Pressable
          style={styles.avatar}
          accessibilityRole="button"
          accessibilityLabel="Open my profile"
          onPress={() =>
            navigation.navigate("Profile")
          }
        >
          <Ionicons
            name="person-outline"
            size={21}
            color={colors.primary}
          />
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              if (!availabilityLock.current) {
                void loadProfile(true);
              }
            }}
            colors={[colors.primary]}
            tintColor={colors.primary}
          />
        }
      >
        <View style={styles.greeting}>
          <Text style={styles.welcome}>
            Welcome back 👋
          </Text>

          <Text style={styles.greetingTitle}>
            Hello, {firstName}!
          </Text>

          <Text style={styles.subtitle}>
            Together, we can save lives.
          </Text>
        </View>

        <View style={styles.hero}>
          <View style={styles.heroCircle} />

          <View style={styles.heroContent}>
            <Text style={styles.heroTitle}>
              Every drop counts.
            </Text>

            <Text style={styles.heroDescription}>
              Help someone find the blood they need.
            </Text>

            <Pressable
              style={styles.heroButton}
              onPress={() =>
                navigation.navigate("Requests")
              }
            >
              <Text style={styles.heroButtonText}>
                Blood requests
              </Text>

              <Ionicons
                name="arrow-forward"
                size={16}
                color={colors.primary}
              />
            </Pressable>
          </View>

          <View style={styles.heroIcon}>
            <Ionicons
              name="water"
              size={82}
              color={colors.white}
            />
          </View>
        </View>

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
              <Ionicons
                name="water"
                size={23}
                color={colors.primary}
              />

              <Text style={styles.bloodGroupText}>
                {bloodGroup}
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
          <Pressable
            style={styles.statusCard}
            onPress={() =>
              navigation.navigate("Profile")
            }
          >
            <View style={styles.actionIcon}>
              <Ionicons
                name="heart-outline"
                color={colors.primary}
                size={25}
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
              size={20}
              color={colors.textMuted}
            />
          </Pressable>
        )}

        <Text style={styles.sectionTitle}>
          Quick actions
        </Text>

        <View style={styles.actionGrid}>
          {quickActions.map((action) => (
            <Pressable
              key={action.title}
              onPress={() =>
                navigation.navigate(action.screen)
              }
              style={({ pressed }) => [
                styles.actionCard,
                pressed && styles.pressed,
              ]}
            >
              <View style={styles.actionIcon}>
                <Ionicons
                  name={action.icon}
                  size={25}
                  color={colors.primary}
                />
              </View>

              <Text style={styles.actionTitle}>
                {action.title}
              </Text>

              <Text style={styles.actionDescription}>
                {action.description}
              </Text>
            </Pressable>
          ))}
        </View>

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>
            Recent requests
          </Text>

          <Pressable
            onPress={() =>
              navigation.navigate("Requests")
            }
          >
            <Text style={styles.link}>View all</Text>
          </Pressable>
        </View>

        <View style={styles.emptyCard}>
          <EmptyState
            icon="clipboard-outline"
            title="Blood requests"
            description="Recent blood requests will appear here once this feature is available."
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
