import {
  useEffect,
  useRef,
  useState,
} from "react";

import {
  View,
  Text,
  Switch,
  StyleSheet,
  ActivityIndicator,
  Alert,
  Pressable,
} from "react-native";

import { Ionicons } from "@expo/vector-icons";

import {
  useIsFocused,
} from "@react-navigation/native";

import { useAuth } from "../../context/AuthContext";

import {
  notificationPreferenceApi,
} from "../../api/notificationPreference.api";

import type {
  NotificationPreferences as Preferences,
} from "../../types/notification-preference.types";

import { colors } from "../../theme";

export default function NotificationPreferences() {
  const {
    authenticatedRequest,
    user,
  } = useAuth();

  const isFocused = useIsFocused();

  const [preferences, setPreferences] =
    useState<Preferences | null>(null);

  const [loading, setLoading] =
    useState(true);

  const [saving, setSaving] =
    useState(false);

  const [error, setError] =
    useState(false);

  const [retry, setRetry] =
    useState(0);

  const savingRef = useRef(false);

  const requestVersion = useRef(0);

  const authenticatedRequestRef =
    useRef(authenticatedRequest);

  authenticatedRequestRef.current =
    authenticatedRequest;

  // LOAD CURRENT PREFERENCES
  useEffect(() => {
    if (!isFocused || !user?.id) {
      return;
    }

    const version = ++requestVersion.current;

    setLoading(true);
    setError(false);
    setPreferences(null);

    async function loadPreferences() {
      try {
        const result =
          await authenticatedRequestRef.current(
            (token) =>
              notificationPreferenceApi.getMine(token)
          );

        if (version === requestVersion.current) {
          setPreferences(result);
        }

      } catch {
        if (version === requestVersion.current) {
          setError(true);
        }

      } finally {
        if (version === requestVersion.current) {
          setLoading(false);
        }
      }
    }

    void loadPreferences();

    return () => {
      requestVersion.current++;
    };

  }, [isFocused, user?.id, retry]);

  // UPDATE NOTIFICATION CONSENT
  async function handleToggle(value: boolean) {
    if (
      !preferences?.isDonor ||
      savingRef.current
    ) {
      return;
    }

    const version = requestVersion.current;

    savingRef.current = true;
    setSaving(true);

    try {
      const result =
        await authenticatedRequestRef.current(
          (token) =>
            notificationPreferenceApi.updateMine(
              {
                nearbyAlertsEnabled: value,
              },
              token
            )
        );

      if (version === requestVersion.current) {
        setPreferences(result);
      }

    } catch (error) {
      if (version === requestVersion.current) {
        Alert.alert(
          "Unable to update preferences",

          error instanceof Error
            ? error.message
            : "Please try again."
        );
      }

    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }

  if (error) {
    return (
      <Pressable
        style={styles.container}
        onPress={() =>
          setRetry((previous) => previous + 1)
        }
      >
        <Text style={styles.description}>
          Unable to load preferences. Tap to retry.
        </Text>
      </Pressable>
    );
  }

  // ONLY DONORS CAN ENABLE GEOGRAPHIC ALERTS
  if (!preferences?.isDonor) {
    return null;
  }

  return (
    <View style={styles.container}>
      <View style={styles.row}>
        <View style={styles.iconContainer}>
          <Ionicons
            name="notifications-outline"
            size={23}
            color={colors.primary}
          />
        </View>

        <View style={styles.content}>
          <Text style={styles.title}>
            Nearby donation alerts
          </Text>

          <Text style={styles.description}>
            Receive alerts for potentially compatible
            blood requests near your registered location.
          </Text>
        </View>

        <Switch
          value={preferences.nearbyAlertsEnabled}
          onValueChange={handleToggle}
          disabled={saving}
          trackColor={{
            false: colors.border,
            true: colors.primary,
          }}
          thumbColor="#FFFFFF"
          accessibilityLabel="Nearby donation alerts"
        />
      </View>

      <Text style={styles.hint}>
        You can turn off nearby alerts at any time.
        Other donation notifications will remain active.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    backgroundColor: colors.background,
    gap: 10,
  },

  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },

  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#FEE2E2",
    justifyContent: "center",
    alignItems: "center",
  },

  content: {
    flex: 1,
    gap: 4,
  },

  title: {
    color: colors.text,
    fontSize: 14,
    fontWeight: "600",
  },

  description: {
    color: colors.textMuted,
    fontSize: 12,
    lineHeight: 18,
  },

  hint: {
    color: colors.textMuted,
    fontSize: 11,
    lineHeight: 16,
  },

  loading: {
    padding: 12,
    alignItems: "center",
  },
});