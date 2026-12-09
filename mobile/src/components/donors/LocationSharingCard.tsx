import {
  useCallback,
  useState,
  useRef,
} from "react";

import {
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
  Alert,
} from "react-native";

import { useFocusEffect } from "@react-navigation/native";

import { useAuth } from "../../context/AuthContext";
import { donorLocationApi } from "../../api/donorLocation.api";
import { getCurrentCoordinates } from "../../utils/location";

import Button from "../ui/Button";

import type {
  DonorLocation,
} from "../../types/location.types";

export function LocationSharingCard() {
  const { authenticatedRequest } = useAuth();

  const requestRef = useRef(authenticatedRequest);
  requestRef.current = authenticatedRequest;

  const [location, setLocation] =
    useState<DonorLocation | null>(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [error, setError] =
    useState<string | null>(null);

  const loadLocation = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const result = await requestRef.current(
        (token) =>
          donorLocationApi.getLocation(token)
      );

      setLocation(result);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load your location."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void loadLocation();
    }, [loadLocation])
  );

  function handleShareLocation() {
    Alert.alert(
      "Share approximate location?",

      "Available donors may appear on the donor map " +
        "with their blood group and approximate area. " +
        "You can stop sharing at any time.",

      [
        {
          text: "Cancel",
          style: "cancel",
        },

        {
          text: "Share location",

          onPress: async () => {
            try {
              setSaving(true);

              const coordinates =
                await getCurrentCoordinates();

              await requestRef.current((token) =>
                donorLocationApi.upsertLocation(
                  coordinates,
                  token
                )
              );

              await loadLocation();
            } catch (err) {
              Alert.alert(
                "Location sharing",

                err instanceof Error
                  ? err.message
                  : "Unable to share your location."
              );
            } finally {
              setSaving(false);
            }
          },
        },
      ]
    );
  }

  function handleRemoveLocation() {
    Alert.alert(
      "Stop sharing location?",

      "You will no longer appear in nearby donor " +
        "searches or on the donor map.",

      [
        {
          text: "Cancel",
          style: "cancel",
        },

        {
          text: "Stop sharing",
          style: "destructive",

          onPress: async () => {
            try {
              setSaving(true);

              await requestRef.current((token) =>
                donorLocationApi.removeLocation(token)
              );

              setLocation(null);
            } catch (err) {
              Alert.alert(
                "Error",

                err instanceof Error
                  ? err.message
                  : "Unable to remove your location."
              );
            } finally {
              setSaving(false);
            }
          },
        },
      ]
    );
  }

  return (
    <View style={styles.card}>
      <Text style={styles.title}>
        Location sharing
      </Text>

      <Text style={styles.description}>
        Help nearby requesters discover you when
        you are available to donate.
      </Text>

      {loading ? (
        <ActivityIndicator color="#DC2626" />
      ) : error ? (
        <View style={styles.actions}>
          <Text style={styles.error}>
            {error}
          </Text>

          <Button
            title="Try again"
            variant="outline"
            onPress={loadLocation}
          />
        </View>
      ) : (
        <>
          <View style={styles.statusBox}>
            <View style={styles.statusRow}>
              <View
                style={[
                  styles.statusDot,

                  location
                    ? styles.activeDot
                    : styles.inactiveDot,
                ]}
              />

              <Text
                style={[
                  styles.statusText,
                  location && styles.activeText,
                ]}
              >
                {location
                  ? "Location sharing enabled"
                  : "Location not shared"}
              </Text>
            </View>

            <Text style={styles.description}>
              {location
                ? "Your approximate location is saved."
                : "Enable sharing to appear in nearby donor searches."}
            </Text>

            {location && (
              <Text style={styles.timestamp}>
                Last updated:{" "}
                {new Date(
                  location.updatedAt
                ).toLocaleDateString()}
              </Text>
            )}
          </View>

          <Text style={styles.privacyText}>
            Your blood group and approximate area
            may appear on the donor map when you
            are available. Exact GPS coordinates
            are not shared.
          </Text>

          <View style={styles.actions}>
            <Button
              title={
                location
                  ? "Update my location"
                  : "Enable location sharing"
              }
              onPress={handleShareLocation}
              loading={saving}
              disabled={saving}
            />

            {location && (
              <Button
                title="Stop sharing location"
                variant="outline"
                onPress={handleRemoveLocation}
                disabled={saving}
              />
            )}
          </View>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E5E7EB",
    borderRadius: 16,
    padding: 16,
    gap: 12,
  },

  title: {
    fontSize: 18,
    fontWeight: "700",
    color: "#111827",
  },

  description: {
    fontSize: 14,
    lineHeight: 21,
    color: "#6B7280",
  },

  statusBox: {
    backgroundColor: "#F8FAFC",
    borderRadius: 12,
    padding: 12,
    gap: 8,
  },

  statusRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },

  statusDot: {
    width: 9,
    height: 9,
    borderRadius: 5,
  },

  activeDot: {
    backgroundColor: "#16A34A",
  },

  inactiveDot: {
    backgroundColor: "#9CA3AF",
  },

  statusText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#374151",
  },

  activeText: {
    color: "#16A34A",
  },

  timestamp: {
    color: "#9CA3AF",
    fontSize: 12,
  },

  privacyText: {
    color: "#6B7280",
    fontSize: 12,
    lineHeight: 18,
  },

  actions: {
    gap: 10,
  },

  error: {
    color: "#DC2626",
    fontSize: 14,
  },
});