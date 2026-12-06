import {
  View,
  Text,
  Pressable,
  StyleSheet,
} from "react-native";

import { Ionicons } from "@expo/vector-icons";

import { BLOOD_GROUPS } from "../../constants/bloodGroups";

import {
  URGENCY_OPTIONS,
  STATUS_CONFIG,
} from "../../constants/request.constants";

import type {
  BloodRequest,
} from "../../types/bloodRequest.types";

import {
  colors,
  spacing,
  radius,
} from "../../theme";

interface Props {
  request: BloodRequest;
  onPress: () => void;
}

export default function BloodRequestCard({
  request,
  onPress,
}: Props) {
  const bloodGroup = BLOOD_GROUPS.find(
    (group) => group.value === request.bloodGroup
  )?.label;

  const urgency = URGENCY_OPTIONS.find(
    (item) => item.value === request.urgency
  )!;

  const effectiveStatus =
    request.status === "OPEN" &&
    new Date(request.neededBy).getTime() <= Date.now()
      ? "EXPIRED"
      : request.status;

  const status = STATUS_CONFIG[effectiveStatus];

  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        pressed && { opacity: 0.7 },
      ]}
    >
      <View style={styles.header}>
        <View style={styles.bloodBadge}>
          <Ionicons
            name="water"
            size={22}
            color={colors.primary}
          />

          <Text style={styles.bloodGroup}>
            {bloodGroup}
          </Text>
        </View>

        <View style={styles.headerContent}>
          <View
            style={[
              styles.badge,
              { backgroundColor: urgency.background },
            ]}
          >
            <Text
              style={[
                styles.badgeText,
                { color: urgency.color },
              ]}
            >
              {urgency.label.toUpperCase()}
            </Text>
          </View>

          <Text
            style={styles.hospital}
            numberOfLines={1}
          >
            {request.hospital}
          </Text>

          <Text
            style={styles.patient}
            numberOfLines={1}
          >
            Patient: {request.patientName}
          </Text>
        </View>
      </View>

      <View style={styles.row}>
        <Ionicons
          name="location-outline"
          size={17}
          color={colors.textSecondary}
        />

        <Text style={styles.meta}>
          {request.city}
        </Text>

        <View style={{ flex: 1 }} />

        <Ionicons
          name="water-outline"
          size={17}
          color={colors.primary}
        />

        <Text style={styles.meta}>
          {request.unitsNeeded}{" "}
          {request.unitsNeeded === 1 ? "unit" : "units"}
        </Text>
      </View>

      <View style={styles.row}>
        <Ionicons
          name="calendar-outline"
          size={17}
          color={colors.textSecondary}
        />

        <Text style={styles.meta}>
          Needed by{" "}
          {new Date(request.neededBy).toLocaleDateString()}
        </Text>
      </View>

      <View style={styles.divider} />

      <View style={styles.row}>
        <View
          style={[
            styles.badge,
            { backgroundColor: status.background },
          ]}
        >
          <Text
            style={[
              styles.badgeText,
              { color: status.color },
            ]}
          >
            {status.label}
          </Text>
        </View>

        <View style={{ flex: 1 }} />

        <Text style={styles.link}>
          View details
        </Text>

        <Ionicons
          name="chevron-forward"
          size={16}
          color={colors.primary}
        />
      </View>
    </Pressable>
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

  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
  },

  headerContent: {
    flex: 1,
    gap: 5,
  },

  bloodBadge: {
    width: 64,
    height: 76,
    borderRadius: radius.md,
    backgroundColor: colors.primaryLight,
    justifyContent: "center",
    alignItems: "center",
    gap: 4,
  },

  bloodGroup: {
    fontSize: 23,
    fontWeight: "700",
    color: colors.primary,
  },

  hospital: {
    color: colors.text,
    fontSize: 16,
    fontWeight: "700",
  },

  patient: {
    color: colors.textSecondary,
    fontSize: 12,
  },

  badge: {
    alignSelf: "flex-start",
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: radius.full,
  },

  badgeText: {
    fontSize: 11,
    fontWeight: "700",
  },

  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },

  meta: {
    color: colors.textSecondary,
    fontSize: 13,
  },

  divider: {
    height: 1,
    backgroundColor: colors.border,
  },

  link: {
    color: colors.primary,
    fontSize: 13,
    fontWeight: "600",
  },
});
