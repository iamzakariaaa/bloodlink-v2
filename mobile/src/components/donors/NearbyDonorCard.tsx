import {
  View,
  Text,
  StyleSheet,
} from "react-native";

import { Ionicons } from "@expo/vector-icons";

import {
  colors,
  spacing,
  radius,
} from "../../theme";

import {
  BLOOD_GROUPS,
} from "../../constants/bloodGroups";

import {
  DISTANCE_LABELS,
} from "../../constants/distance.constants";

import type {
  NearbyDonor,
} from "../../types/donor.types";

interface Props {
  donor: NearbyDonor;
}

export function NearbyDonorCard({ donor }: Props) {
  const bloodGroup = BLOOD_GROUPS.find(
    (group) => group.value === donor.bloodGroup
  )?.label;

  const exact = donor.matchType === "EXACT";

  return (
    <View style={styles.card}>
      <View style={styles.topRow}>
        <View style={styles.bloodBadge}>
          <Text style={styles.bloodGroup}>
            {bloodGroup}
          </Text>
        </View>

        <View style={styles.info}>
          <Text style={styles.title}>
            Available donor
          </Text>

          <View style={styles.infoRow}>
            <Ionicons
              name="location-outline"
              size={15}
              color={colors.textSecondary}
            />

            <Text style={styles.secondary}>
              {donor.city}
            </Text>
          </View>
        </View>

        <View
          style={[
            styles.matchBadge,
            exact && styles.exactBadge,
          ]}
        >
          <Text
            style={[
              styles.matchText,
              exact && styles.exactText,
            ]}
          >
            {exact ? "Exact match" : "Compatible"}
          </Text>
        </View>
      </View>

      <View style={styles.divider} />

      <View style={styles.bottomRow}>
        <View style={styles.infoRow}>
          <Ionicons
            name="navigate-outline"
            size={18}
            color={colors.primary}
          />

          <Text style={styles.distance}>
            {DISTANCE_LABELS[donor.distanceBand]}
          </Text>
        </View>

        <View style={styles.infoRow}>
          <View style={styles.availableDot} />

          <Text style={styles.availableText}>
            Available
          </Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    backgroundColor: colors.background,
    gap: spacing.md,
  },

  topRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },

  bloodBadge: {
    width: 52,
    height: 52,
    borderRadius: radius.md,
    backgroundColor: colors.primaryLight,
    alignItems: "center",
    justifyContent: "center",
  },

  bloodGroup: {
    fontSize: 22,
    fontWeight: "700",
    color: colors.primary,
  },

  info: {
    flex: 1,
    gap: 4,
  },

  title: {
    fontSize: 15,
    fontWeight: "600",
    color: colors.text,
  },

  secondary: {
    fontSize: 13,
    color: colors.textSecondary,
  },

  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },

  matchBadge: {
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderRadius: radius.full,
    backgroundColor: colors.surface,
  },

  exactBadge: {
    backgroundColor: colors.primaryLight,
  },

  matchText: {
    color: colors.textSecondary,
    fontSize: 11,
    fontWeight: "600",
  },

  exactText: {
    color: colors.primary,
  },

  divider: {
    height: 1,
    backgroundColor: colors.border,
  },

  bottomRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },

  distance: {
    color: colors.primary,
    fontWeight: "600",
    fontSize: 14,
  },

  availableDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.success,
  },

  availableText: {
    color: colors.success,
    fontSize: 12,
    fontWeight: "500",
  },
});