import {
  View,
  Text,
  StyleSheet,
} from "react-native";

import { Ionicons } from "@expo/vector-icons";

import { BLOOD_GROUPS } from "../../constants/bloodGroups";

import type {
  RankedDonor,
} from "../../types/donor.types";

import {
  colors,
  spacing,
  radius,
} from "../../theme";

interface Props {
  donor: RankedDonor;
}

export default function DonorCard({
  donor,
}: Props) {
  const bloodGroup = BLOOD_GROUPS.find(
    (group) =>
      group.value === donor.bloodGroup
  )?.label;

  const exactMatch =
    donor.matchType === "EXACT";

  return (
    <View style={styles.card}>
      <View style={styles.row}>
        <View style={styles.bloodBadge}>
          <Ionicons
            name="water"
            size={24}
            color={colors.primary}
          />

          <Text style={styles.bloodGroup}>
            {bloodGroup}
          </Text>
        </View>

        <View style={styles.info}>
          <Text style={styles.title}>
            Registered donor
          </Text>

          <View style={styles.location}>
            <Ionicons
              name="location-outline"
              size={16}
              color={colors.textSecondary}
            />

            <Text style={styles.city}>
              {donor.city}
            </Text>
          </View>

          <View style={styles.location}>
            <View style={styles.availableDot} />

            <Text style={styles.available}>
              Available at time of search
            </Text>
          </View>
        </View>
      </View>

      <View style={styles.divider} />

      <View style={styles.row}>
        <Ionicons
          name={
            exactMatch
              ? "checkmark-circle"
              : "checkmark-circle-outline"
          }
          size={20}
          color={
            exactMatch
              ? colors.success
              : colors.textSecondary
          }
        />

        <Text
          style={[
            styles.matchText,
            {
              color: exactMatch
                ? colors.success
                : colors.textSecondary,
            },
          ]}
        >
          {exactMatch
            ? "Exact blood group match"
            : "Potential blood group match"}
        </Text>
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

  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },

  bloodBadge: {
    width: 65,
    height: 76,
    borderRadius: radius.md,
    backgroundColor: colors.primaryLight,
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
  },

  bloodGroup: {
    color: colors.primary,
    fontSize: 23,
    fontWeight: "700",
  },

  info: {
    flex: 1,
    gap: 7,
  },

  title: {
    fontSize: 16,
    fontWeight: "600",
    color: colors.text,
  },

  location: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },

  city: {
    color: colors.textSecondary,
    fontSize: 13,
  },

  availableDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: colors.success,
  },

  available: {
    fontSize: 12,
    color: colors.success,
  },

  divider: {
    height: 1,
    backgroundColor: colors.border,
  },

  matchText: {
    flex: 1,
    fontSize: 13,
    fontWeight: "500",
  },
});
