import {
  useEffect,
  useState,
  useRef,
} from "react";

import {
  View,
  Text,
  TextInput,
  StyleSheet,
  ActivityIndicator,
  Alert,
} from "react-native";

import { Ionicons } from "@expo/vector-icons";

import { useAuth } from "../../context/AuthContext";
import { profileApi } from "../../api/profile.api";

import {
  donationResponseApi,
} from "../../api/donationResponse.api";

import {
  isBloodCompatible,
} from "../../utils/blood-compatibility";

import { BLOOD_GROUPS } from "../../constants/bloodGroups";

import  Button  from "../ui/Button";
import DonationResponseCard from "./DonationResponseCard";

import type {
  BloodRequest,
} from "../../types/bloodRequest.types";

import type {
  DonorProfile,
} from "../../types/profile.types";

import type {
  DonationResponse,
} from "../../types/donationResponse.types";

import {
  colors,
  spacing,
  radius,
} from "../../theme";

interface Props {
  request: BloodRequest;
}

export default function DonorResponsePanel({
  request,
}: Props) {
  const { user, authenticatedRequest } = useAuth();

  const [donor, setDonor] =
    useState<DonorProfile | null>(null);

  const [response, setResponse] =
    useState<DonationResponse | null>(null);

  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);

  const requestRef = useRef(authenticatedRequest);
  requestRef.current = authenticatedRequest;

  const actionLock = useRef(false);

  useEffect(() => {
    let active = true;

    const loadData = async () => {
      setLoading(true);
      setError("");

      try {
        const [profile, existingResponse] =
          await Promise.all([
            requestRef.current(
              (token) => profileApi.getMe(token)
            ),

            requestRef.current(
              (token) =>
                donationResponseApi.getMyResponse(
                  request.id,
                  token
                )
            ),
          ]);

        if (!active) return;

        setDonor(profile.donorProfile);
        setResponse(existingResponse);
      } catch (err) {
        if (!active) return;

        setError(
          err instanceof Error
            ? err.message
            : "Unable to load donation information"
        );
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    void loadData();

    return () => {
      active = false;
    };
  }, [request.id, user?.id, retry]);

  const requestOpen =
    request.status === "OPEN" &&
    new Date(request.neededBy).getTime() >
      Date.now();

  const compatible =
    donor !== null &&
    isBloodCompatible(
      donor.bloodGroup,
      request.bloodGroup
    );

  const canRespond =
    requestOpen &&
    user?.id !== request.userId &&
    donor?.isAvailable === true &&
    compatible &&
    response === null;

  const submitResponse = async () => {
    if (!canRespond || actionLock.current) {
      return;
    }

    actionLock.current = true;
    setSubmitting(true);

    try {
      const result = await authenticatedRequest(
        (token) =>
          donationResponseApi.create(
            {
              requestId: request.id,
              message: message.trim() || null,
            },
            token
          )
      );

      setResponse(result);
      setMessage("");
    } catch (err) {
      Alert.alert(
        "Unable to submit response",
        err instanceof Error
          ? err.message
          : "Please try again."
      );

      setRetry((value) => value + 1);
    } finally {
      actionLock.current = false;
      setSubmitting(false);
    }
  };

  const withdrawResponse = async () => {
    if (!response || actionLock.current) {
      return;
    }

    actionLock.current = true;
    setSubmitting(true);

    try {
      const result = await authenticatedRequest(
        (token) =>
          donationResponseApi.updateStatus(
            response.id,
            "WITHDRAWN",
            token
          )
      );

      setResponse(result);
    } catch (err) {
      Alert.alert(
        "Unable to withdraw response",
        err instanceof Error
          ? err.message
          : "Please try again."
      );

      setRetry((value) => value + 1);
    } finally {
      actionLock.current = false;
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <ActivityIndicator
        color={colors.primary}
      />
    );
  }

  if (error) {
    return (
      <View style={styles.card}>
        <Text style={styles.caption}>
          {error}
        </Text>

        <Button
          title="Try again"
          variant="outline"
          onPress={() =>
            setRetry((value) => value + 1)
          }
        />
      </View>
    );
  }

  if (response) {
    return (
      <View style={styles.section}>
        <Text style={styles.title}>
          Your donation response
        </Text>

        <DonationResponseCard
          response={response}
          mode="outgoing"
          updating={submitting}
          onStatusChange={(_, status) => {
            if (status === "WITHDRAWN") {
              void withdrawResponse();
            }
          }}
        />
      </View>
    );
  }

  if (!requestOpen) {
    return (
      <View style={styles.card}>
        <Text style={styles.caption}>
          This request is no longer
          accepting donation responses.
        </Text>
      </View>
    );
  }

  if (!donor) {
    return (
      <View style={styles.card}>
        <Ionicons
          name="heart-outline"
          size={30}
          color={colors.primary}
        />

        <Text style={styles.title}>
          Become a donor
        </Text>

        <Text style={styles.caption}>
          Register as a donor from your Profile
          tab before responding to blood requests.
        </Text>
      </View>
    );
  }

  if (!donor.isAvailable) {
    return (
      <View style={styles.card}>
        <Text style={styles.title}>
          You are currently unavailable
        </Text>

        <Text style={styles.caption}>
          Enable your donor availability on
          the dashboard before responding.
        </Text>
      </View>
    );
  }

  if (!compatible) {
    return (
      <View style={styles.card}>
        <Ionicons
          name="information-circle-outline"
          size={28}
          color={colors.textSecondary}
        />

        <Text style={styles.title}>
          Blood group does not match
        </Text>

        <Text style={styles.caption}>
          Your registered blood group is not a
          potential red blood cell match for
          this request.
        </Text>
      </View>
    );
  }

  const bloodGroup = BLOOD_GROUPS.find(
    (group) => group.value === donor.bloodGroup
  )?.label;

  return (
    <View style={styles.card}>
      <View style={styles.row}>
        <Ionicons
          name="checkmark-circle"
          size={28}
          color={colors.success}
        />

        <Text style={styles.matchTitle}>
          Potential blood group match
        </Text>
      </View>

      <Text style={styles.caption}>
        Your blood group: {bloodGroup}
      </Text>

      <Text style={styles.label}>
        Message (optional)
      </Text>

      <TextInput
        style={styles.input}
        placeholder="I am available to donate..."
        placeholderTextColor={colors.textMuted}
        multiline
        maxLength={500}
        value={message}
        onChangeText={setMessage}
        editable={!submitting}
      />

      <Text style={styles.counter}>
        {message.length}/500
      </Text>

      <Button
        title="I'm willing to donate"
        loading={submitting}
        disabled={!canRespond || submitting}
        onPress={submitResponse}
      />

      <Text style={styles.caption}>
        Blood group matching does not confirm
        medical eligibility. Healthcare
        professionals must verify compatibility
        and eligibility before donation.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: spacing.md,
  },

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

  title: {
    color: colors.text,
    fontSize: 17,
    fontWeight: "700",
  },

  matchTitle: {
    flex: 1,
    color: colors.success,
    fontSize: 16,
    fontWeight: "600",
  },

  label: {
    color: colors.text,
    fontSize: 14,
    fontWeight: "600",
  },

  caption: {
    color: colors.textSecondary,
    fontSize: 13,
    lineHeight: 20,
  },

  counter: {
    fontSize: 12,
    color: colors.textMuted,
    textAlign: "right",
  },

  input: {
    minHeight: 100,
    textAlignVertical: "top",
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    color: colors.text,
    fontSize: 14,
  },
});
