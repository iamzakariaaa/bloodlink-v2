import { useEffect, useRef, useState } from "react";
import { Alert, View, Text, StyleSheet } from "react-native";
import { StatusBar } from "expo-status-bar";

import { SafeAreaProvider } from "react-native-safe-area-context";

// Onboarding screens
import SplashScreen from "./src/screens/onboarding/SplashScreen";
import OnboardingScreen from "./src/screens/onboarding/OnboardingScreen";

// Authentication screens
import LoginScreen from "./src/screens/auth/LoginScreen";
import RegisterScreen from "./src/screens/auth/RegisterScreen";

// ProfileGate is responsible for determining whether the user has completed their profile.
import ProfileGate from "./src/screens/profile/ProfileGate";

// Authentication context
import {
  AuthProvider,
  useAuth,
} from "./src/context/AuthContext";

// Components
import  Button  from "./src/components/ui/Button";

// Services
import { onboardingStorage } from "./src/services/onboarding.storage";

// Theme
import { colors, spacing } from "./src/theme";

type AppScreen = "splash" | "onboarding" | "auth";
type AuthMode = "login" | "register";

function AppContent() {
  const {
    user,
    isInitializing,
    initializationError,
    restoreSession,
  } = useAuth();

  const [screen, setScreen] =
    useState<AppScreen>("splash");

  const [authMode, setAuthMode] =
    useState<AuthMode>("login");

  const [completing, setCompleting] =
    useState(false);

  const completionLock = useRef(false);

  useEffect(() => {
    let active = true;

    let timeout:
      | ReturnType<typeof setTimeout>
      | undefined;

    const initializeApp = async () => {
      const startedAt = Date.now();

      let completed = false;

      try {
        completed = await onboardingStorage.isCompleted();
      } catch (error) {
        console.error("Initialization error:", error);
      }

      const remainingTime = Math.max(
        0,
        1600 - (Date.now() - startedAt)
      );

      if (!active) return;

      timeout = setTimeout(() => {
        if (active) {
          setScreen(
            completed ? "auth" : "onboarding"
          );
        }
      }, remainingTime);
    };

    void initializeApp();

    return () => {
      active = false;

      if (timeout) {
        clearTimeout(timeout);
      }
    };
  }, []);

  // Return to login after successful authentication
  // and subsequent logout.
  useEffect(() => {
    if (user) {
      setAuthMode("login");
    }
  }, [user]);

  const handleOnboardingComplete = async (
    mode: AuthMode
  ) => {
    if (completionLock.current) return;

    completionLock.current = true;
    setCompleting(true);

    try {
      await onboardingStorage.complete();

      setAuthMode(mode);
      setScreen("auth");
    } catch (error) {
      console.error(
        "Onboarding storage error:",
        error
      );

      Alert.alert(
        "Something went wrong",
        "Please try again."
      );
    } finally {
      completionLock.current = false;
      setCompleting(false);
    }
  };

  const renderScreen = () => {
    // Wait for onboarding and authentication initialization.
    if (screen === "splash" || isInitializing) {
      return <SplashScreen />;
    }

    // Handle session restoration errors.
    if (initializationError) {
      return (
        <View style={styles.errorContainer}>
          <Text style={styles.errorTitle}>
            Connection unavailable
          </Text>

          <Text style={styles.errorMessage}>
            {initializationError}
          </Text>

          <Button
            title="Try Again"
            onPress={() => void restoreSession()}
          />
        </View>
      );
    }

    // Authenticated users go directly to HomeScreen.
    if (user) {
      return <ProfileGate key={user.id} />;
    }

    // Unauthenticated users follow the existing flow.
    switch (screen) {
      case "onboarding":
        return (
          <OnboardingScreen
            onComplete={handleOnboardingComplete}
            completing={completing}
          />
        );

      case "auth":
        return authMode === "login" ? (
          <LoginScreen
            onRegister={() =>
              setAuthMode("register")
            }
          />
        ) : (
          <RegisterScreen
            onLogin={() =>
              setAuthMode("login")
            }
          />
        );

      default:
        return <SplashScreen />;
    }
  };

  return renderScreen();
}

export default function App() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <StatusBar style="dark" />

        <AppContent />
      </AuthProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  errorContainer: {
    flex: 1,
    justifyContent: "center",
    backgroundColor: colors.background,
    padding: spacing.lg,
    gap: spacing.md,
  },

  errorTitle: {
    fontSize: 24,
    fontWeight: "700",
    color: colors.text,
    textAlign: "center",
  },

  errorMessage: {
    fontSize: 16,
    color: colors.textSecondary,
    textAlign: "center",
    lineHeight: 24,
  },
});
