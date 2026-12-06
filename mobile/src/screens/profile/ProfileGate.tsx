import { useEffect, useState, useRef } from "react";

import {
  View,
  Text,
  ActivityIndicator,
  StyleSheet,
  Alert,
} from "react-native";

import { SafeAreaView } from "react-native-safe-area-context";

import { useAuth } from "../../context/AuthContext";
import { profileApi } from "../../api/profile.api";
import  Button  from "../../components/ui/Button";
import MainNavigator from "../../navigation/MainNavigator";
import ProfileSetupScreen from "./ProfileSetupScreen";
import DonorSetupScreen from "./DonorSetupScreen";
import HomeScreen from "../home/HomeScreen";

import { colors, spacing } from "../../theme";

type ProfileStep =
  | "loading"
  | "personal"
  | "donor"
  | "home"
  | "error";

export default function ProfileGate() {
  const {
    user,
    authenticatedRequest,
    logout,
  } = useAuth();

  const [step, setStep] =
    useState<ProfileStep>("loading");

  const [error, setError] = useState("");

  const [retry, setRetry] = useState(0);

  const requestRef = useRef(authenticatedRequest);

  requestRef.current = authenticatedRequest;

  useEffect(() => {
    let active = true;

    const checkProfile = async () => {
      setStep("loading");
      setError("");

      try {
        const profile = await requestRef.current(
          (token) => profileApi.getMe(token)
        );

        if (!active) return;

        setStep(
          profile.isProfileComplete
            ? "home"
            : "personal"
        );
      } catch (error) {
        if (!active) return;

        setError(
          error instanceof Error
            ? error.message
            : "Unable to load your profile"
        );

        setStep("error");
      }
    };

    void checkProfile();

    return () => {
      active = false;
    };
  }, [user?.id, retry]);

  const handleLogout = async () => {
    try {
      await logout();
    } catch (error) {
      Alert.alert(
        "Logout failed",
        error instanceof Error
          ? error.message
          : "Please try again"
      );
    }
  };

  if (step === "loading") {
    return (
      <SafeAreaView style={styles.center}>
        <ActivityIndicator
          size="large"
          color={colors.primary}
        />

        <Text style={styles.message}>
          Loading your profile...
        </Text>
      </SafeAreaView>
    );
  }

  if (step === "error") {
    return (
      <SafeAreaView style={styles.center}>
        <Text style={styles.title}>
          Unable to load profile
        </Text>

        <Text style={styles.message}>
          {error}
        </Text>

        <View style={styles.actions}>
          <Button
            title="Try Again"
            onPress={() => setRetry((value) => value + 1)}
          />

          <Button
            title="Sign Out"
            variant="outline"
            onPress={handleLogout}
          />
        </View>
      </SafeAreaView>
    );
  }

  if (step === "personal") {
    return (
      <ProfileSetupScreen
        onComplete={() => setStep("donor")}
      />
    );
  }

  if (step === "donor") {
    return (
      <DonorSetupScreen
        onComplete={() => setStep("home")}
        onSkip={() => setStep("home")}
      />
    );
  }

  return <MainNavigator />;
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    backgroundColor: colors.background,
    alignItems: "center",
    justifyContent: "center",
    padding: spacing.lg,
    gap: spacing.md,
  },

  title: {
    fontSize: 22,
    fontWeight: "700",
    color: colors.text,
    textAlign: "center",
  },

  message: {
    fontSize: 14,
    color: colors.textSecondary,
    textAlign: "center",
  },

  actions: {
    width: "100%",
    gap: spacing.md,
  },
});
