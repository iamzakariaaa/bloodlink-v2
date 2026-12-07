import {
  useEffect,
  useState,
  useRef,
} from "react";

import {
  View,
  Text,
  ScrollView,
  Pressable,
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Modal,
} from "react-native";

import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";

import { useAuth } from "../../context/AuthContext";
import  Button  from "../../components/ui/Button";

import { bloodRequestApi } from "../../api/bloodRequest.api";
import { BLOOD_GROUPS } from "../../constants/bloodGroups";

import {
  URGENCY_OPTIONS,
  STATUS_CONFIG,
} from "../../constants/request.constants";

import type {
  BloodRequest,
} from "../../types/bloodRequest.types";

import DonorResponsePanel from "../../components/donations/DonorResponsePanel";
import RequestResponsesPanel from "../../components/donations/RequestResponsesPanel";
import FindDonorsScreen from "../donors/FindDonorsScreen";
import { colors } from "../../theme";
import { styles } from "./request.styles";

interface Props {
  requestId: string;
  onClose: () => void;
  onEdit: (request: BloodRequest) => void;
  onChanged: () => void;
}

export default function RequestDetailsScreen({
  requestId,
  onClose,
  onEdit,
  onChanged,
}: Props) {
  const { user, authenticatedRequest } = useAuth();

  const [request, setRequest] =
    useState<BloodRequest | null>(null);
  const [showFindDonors, setShowFindDonors] =
    useState(false);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);

  const requestRef = useRef(authenticatedRequest);
  requestRef.current = authenticatedRequest;

  const updateLock = useRef(false);

  useEffect(() => {
    let active = true;

    const loadRequest = async () => {
      setLoading(true);
      setError("");

      try {
        const result = await requestRef.current(
          (token) =>
            bloodRequestApi.getById(requestId, token)
        );

        if (active) {
          setRequest(result);
        }
      } catch (error) {
        if (active) {
          setError(
            error instanceof Error
              ? error.message
              : "Unable to load request"
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    void loadRequest();

    return () => {
      active = false;
    };
  }, [requestId, retry]);

  const updateStatus = async (
    status: "FULFILLED" | "CANCELLED"
  ) => {
    if (updateLock.current) return;

    updateLock.current = true;
    setUpdating(true);

    try {
      const result = await authenticatedRequest(
        (token) =>
          bloodRequestApi.updateStatus(
            requestId,
            status,
            token
          )
      );

      setRequest(result);
      onChanged();
    } catch (error) {
      Alert.alert(
        "Unable to update request",
        error instanceof Error
          ? error.message
          : "Please try again."
      );
    } finally {
      updateLock.current = false;
      setUpdating(false);
    }
  };

  const confirmStatus = (
    status: "FULFILLED" | "CANCELLED"
  ) => {
    const fulfilled = status === "FULFILLED";

    Alert.alert(
      fulfilled
        ? "Mark as fulfilled?"
        : "Cancel request?",
      fulfilled
        ? "Confirm that this request has been fulfilled."
        : "This request will stop accepting donations.",
      [
        {
          text: "Go back",
          style: "cancel",
        },
        {
          text: "Confirm",
          style: fulfilled ? "default" : "destructive",
          onPress: () => void updateStatus(status),
        },
      ]
    );
  };

  const header = (
    <View style={styles.header}>
      <Pressable
        style={styles.iconButton}
        onPress={onClose}
        disabled={updating}
      >
        <Ionicons
          name="arrow-back"
          size={24}
          color={colors.primary}
        />
      </Pressable>

      <Text style={[styles.title, { flex: 1 }]}>
        Request details
      </Text>
    </View>
  );

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        {header}

        <View style={styles.center}>
          <ActivityIndicator
            size="large"
            color={colors.primary}
          />
        </View>
      </SafeAreaView>
    );
  }

  if (error || !request) {
    return (
      <SafeAreaView style={styles.container}>
        {header}

        <View style={styles.center}>
          <Text style={styles.subtitle}>
            {error || "Request not found"}
          </Text>

          <Button
            title="Try again"
            onPress={() => setRetry((value) => value + 1)}
          />
        </View>
      </SafeAreaView>
    );
  }

  const isOwner = user?.id === request.userId;

  const isOpen =
    request.status === "OPEN" &&
    new Date(request.neededBy).getTime() > Date.now();

  const effectiveStatus =
    request.status === "OPEN" && !isOpen
      ? "EXPIRED"
      : request.status;

  const urgency = URGENCY_OPTIONS.find(
    (item) => item.value === request.urgency
  )!;

  const status = STATUS_CONFIG[effectiveStatus];

  const bloodGroup = BLOOD_GROUPS.find(
    (group) => group.value === request.bloodGroup
  )?.label;

  return (
    <SafeAreaView style={styles.container}>
      {header}

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={
          Platform.OS === "ios"
            ? "padding"
            : "height"
        }
      >
        <ScrollView
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
        <View
          style={[
            styles.card,
            {
              alignItems: "center",
              backgroundColor: colors.primaryLight,
              paddingVertical: 28,
            },
          ]}
        >
          <Ionicons
            name="water"
            color={colors.primary}
            size={48}
          />

          <Text
            style={{
              color: colors.primary,
              fontSize: 42,
              fontWeight: "700",
            }}
          >
            {bloodGroup}
          </Text>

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

          <Text style={styles.value}>
            {request.unitsNeeded}{" "}
            {request.unitsNeeded === 1 ? "unit" : "units"}
            {" "}needed
          </Text>
        </View>

        <View style={styles.rowBetween}>
          <Text style={styles.sectionTitle}>
            Request information
          </Text>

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
        </View>

        <View style={styles.card}>
          {[
            ["Patient", request.patientName],
            ["Hospital", request.hospital],
            ["City", request.city],
            ["Requested by", request.user.fullName],
            [
              "Donation deadline",
              new Date(request.neededBy).toLocaleString(),
            ],
            [
              "Created",
              new Date(request.createdAt).toLocaleDateString(),
            ],
          ].map(([label, value], index) => (
            <View key={label} style={styles.field}>
              {index > 0 && (
                <View style={styles.divider} />
              )}

              <Text style={styles.subtitle}>
                {label}
              </Text>

              <Text style={styles.value}>
                {value}
              </Text>
            </View>
          ))}
        </View>

        {request.description && (
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>
              Additional information
            </Text>

            <Text style={styles.subtitle}>
              {request.description}
            </Text>
          </View>
        )}

        {isOwner && isOpen ? (
          <>
            <Text style={styles.sectionTitle}>
              Manage your request
            </Text>
            <Button
              title="Find compatible donors"
              disabled={updating}
              onPress={() =>
                setShowFindDonors(true)
              }
            />
            <Button
              title="Edit request"
              variant="outline"
              disabled={updating}
              onPress={() => onEdit(request)}
            />

            <Button
              title="Mark as fulfilled"
              disabled={updating}
              onPress={() =>
                confirmStatus("FULFILLED")
              }
            />

            <Button
              title="Cancel request"
              variant="outline"
              disabled={updating}
              onPress={() =>
                confirmStatus("CANCELLED")
              }
            />
          </>
          ) : !isOwner ? (
          <DonorResponsePanel
            key={request.id}
            request={request}
          />
        ) : (
          <View style={styles.card}>
            <Text style={styles.subtitle}>
              This request is no longer accepting donors.
            </Text>
          </View>
        )}
        {isOwner && (
          <RequestResponsesPanel
            key={request.id}
            request={request}
          />
        )}
      </ScrollView>
      </KeyboardAvoidingView>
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
            initialBloodGroup={request.bloodGroup}
            initialCity={request.city}
            onClose={() =>
              setShowFindDonors(false)
            }
          />
        )}
      </Modal>
    </SafeAreaView>
  );
}
