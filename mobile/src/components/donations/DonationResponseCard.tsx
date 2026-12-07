import {
  View,
  Text,
  StyleSheet,
  Alert,
} from "react-native";

import { Ionicons } from "@expo/vector-icons";

import  Button  from "../ui/Button";
import { BLOOD_GROUPS } from "../../constants/bloodGroups";

import {
  DONATION_STATUS_CONFIG,
} from "../../constants/donation.constants";

import {
  STATUS_CONFIG,
} from "../../constants/request.constants";

import type {
  DonationResponse,
  DonationStatusUpdate,
} from "../../types/donationResponse.types";

import {
  colors,
  spacing,
  radius,
} from "../../theme";

interface Props {
  response: DonationResponse;
  mode: "incoming" | "outgoing";
  updating?: boolean;

  onStatusChange?: (
    id: string,
    status: DonationStatusUpdate
  ) => void;
}

export default function DonationResponseCard({
  response,
  mode,
  updating = false,
  onStatusChange,
}: Props) {
  const incoming = mode === "incoming";

  const status =
    DONATION_STATUS_CONFIG[response.status];

  const bloodGroup = BLOOD_GROUPS.find(
    (group) =>
      group.value === (
        incoming
          ? response.donor.donorProfile?.bloodGroup
          : response.request.bloodGroup
      )
  )?.label ?? "—";

  const requestOpen =
    response.request.status === "OPEN" &&
    new Date(response.request.neededBy).getTime()
      > Date.now();

  const requestStatus =
    STATUS_CONFIG[
      response.request.status === "OPEN" &&
      !requestOpen
        ? "EXPIRED"
        : response.request.status
    ];

  const canReview =
    incoming &&
    requestOpen &&
    response.status === "PENDING";

  const canWithdraw =
    !incoming &&
    requestOpen &&
    (
      response.status === "PENDING" ||
      response.status === "ACCEPTED"
    );

  const confirmAction = (
    nextStatus: DonationStatusUpdate
  ) => {
    const messages = {
      ACCEPTED: "Accept this donation offer?",
      DECLINED: "Decline this donation offer?",
      WITHDRAWN: "Withdraw your donation offer?",
    };

    Alert.alert(
      messages[nextStatus],
      "Please confirm this action.",
      [
        {
          text: "Cancel",
          style: "cancel",
        },
        {
          text: "Confirm",
          style:
            nextStatus === "ACCEPTED"
              ? "default"
              : "destructive",
          onPress: () =>
            onStatusChange?.(
              response.id,
              nextStatus
            ),
        },
      ]
    );
  };

  return (
    <View style={styles.card}>
      <View style={styles.row}>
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

        <View style={styles.info}>
          <Text style={styles.title}>
            {incoming
              ? response.donor.fullName
              : response.request.hospital}
          </Text>

          <View style={styles.row}>
            <Ionicons
              name="location-outline"
              size={15}
              color={colors.textSecondary}
            />

            <Text style={styles.caption}>
              {incoming
                ? response.donor.profile?.city
                    ?? "City not provided"
                : response.request.city}
            </Text>
          </View>

          <View
            style={[
              styles.badge,
              {
                backgroundColor:
                  status.background,
              },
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
        </View>
      </View>

      {response.message && (
        <View style={styles.messageBox}>
          <Text style={styles.message}>
            {response.message}
          </Text>
        </View>
      )}

      {incoming && (
        <Text style={styles.caption}>
          {response.donor.donorProfile?.isAvailable
            ? "Donor currently available"
            : "Donor currently unavailable"}
        </Text>
      )}

      <Text style={styles.caption}>
        Responded on{" "}
        {new Date(
          response.createdAt
        ).toLocaleDateString()}
      </Text>

      {!requestOpen && (
        <Text
          style={[
            styles.caption,
            { color: requestStatus.color },
          ]}
        >
          Request: {requestStatus.label}
        </Text>
      )}

      {canReview && (
        <>
          <Button
            title="Accept response"
            disabled={
              updating ||
              !response.donor.donorProfile?.isAvailable
            }
            onPress={() =>
              confirmAction("ACCEPTED")
            }
          />

          <Button
            title="Decline response"
            variant="outline"
            disabled={updating}
            onPress={() =>
              confirmAction("DECLINED")
            }
          />
        </>
      )}

      {canWithdraw && (
        <Button
          title="Withdraw response"
          variant="outline"
          disabled={updating}
          onPress={() =>
            confirmAction("WITHDRAWN")
          }
        />
      )}

      {response.status === "ACCEPTED" &&
        requestOpen && (
          <Text style={styles.caption}>
            Donation offer accepted.
            Final donation arrangements must be
            confirmed with the healthcare facility.
          </Text>
        )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: spacing.md,
    gap: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    backgroundColor: colors.background,
  },

  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },

  info: {
    flex: 1,
    gap: 6,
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
    color: colors.primary,
    fontSize: 22,
    fontWeight: "700",
  },

  title: {
    color: colors.text,
    fontSize: 16,
    fontWeight: "600",
  },

  badge: {
    alignSelf: "flex-start",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.full,
  },

  badgeText: {
    fontSize: 12,
    fontWeight: "600",
  },

  messageBox: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: spacing.md,
  },

  message: {
    color: colors.text,
    fontSize: 14,
    lineHeight: 21,
  },

  caption: {
    color: colors.textSecondary,
    fontSize: 12,
    lineHeight: 18,
  },
});
