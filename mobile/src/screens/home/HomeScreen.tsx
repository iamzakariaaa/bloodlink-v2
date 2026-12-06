import { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  Alert,
} from "react-native";

import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";

import { useAuth } from "../../context/AuthContext";
import  Button  from "../../components/ui/Button";
import { colors, spacing, radius } from "../../theme";

export default function HomeScreen() {
  const { user, logout } = useAuth();
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const handleLogout = async () => {
    setIsLoggingOut(true);

    try {
      await logout();
    } catch (error) {
      Alert.alert(
        "Logout failed",
        error instanceof Error
          ? error.message
          : "Please try again"
      );
    } finally {
      setIsLoggingOut(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Ionicons
          name="water"
          size={28}
          color={colors.primary}
        />

        <Text style={styles.brand}>BloodLink</Text>
      </View>

      <View style={styles.content}>
        <View style={styles.avatar}>
          <Ionicons
            name="person-outline"
            size={42}
            color={colors.primary}
          />
        </View>

        <Text style={styles.title}>
          Welcome, {user?.fullName.split(" ")[0]}!
        </Text>

        <Text style={styles.subtitle}>
          You're successfully signed in.
        </Text>

        <View style={styles.card}>
          <Text style={styles.label}>Full name</Text>
          <Text style={styles.value}>{user?.fullName}</Text>

          <View style={styles.divider} />

          <Text style={styles.label}>Email address</Text>
          <Text style={styles.value}>{user?.email}</Text>

          <View style={styles.divider} />

          <View style={styles.status}>
            <Ionicons
              name="shield-checkmark-outline"
              size={20}
              color={colors.success}
            />

            <Text style={styles.statusText}>
              Authenticated session
            </Text>
          </View>
        </View>

        <Button
          title="Sign Out"
          onPress={handleLogout}
          loading={isLoggingOut}
          disabled={isLoggingOut}
        />
      </View>

      <Text style={styles.footer}>
        Connecting donors. Saving lives.
      </Text>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    paddingHorizontal: spacing.lg,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    paddingVertical: spacing.md,
  },
  brand: {
    color: colors.primary,
    fontSize: 22,
    fontWeight: "700",
  },
  content: {
    flex: 1,
    justifyContent: "center",
    gap: spacing.md,
  },
  avatar: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: colors.primaryLight,
    alignItems: "center",
    justifyContent: "center",
    alignSelf: "center",
  },
  title: {
    fontSize: 28,
    fontWeight: "700",
    color: colors.text,
    textAlign: "center",
  },
  subtitle: {
    fontSize: 15,
    color: colors.textSecondary,
    textAlign: "center",
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    gap: spacing.sm,
    marginVertical: spacing.md,
  },
  label: {
    color: colors.textSecondary,
    fontSize: 13,
  },
  value: {
    color: colors.text,
    fontSize: 16,
    fontWeight: "600",
  },
  divider: {
    height: 1,
    backgroundColor: colors.border,
    marginVertical: spacing.sm,
  },
  status: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  statusText: {
    color: colors.success,
    fontSize: 14,
    fontWeight: "500",
  },
  footer: {
    color: colors.textMuted,
    fontSize: 12,
    textAlign: "center",
    paddingVertical: spacing.lg,
  },
});
