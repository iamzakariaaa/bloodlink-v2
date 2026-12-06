import { useEffect, useRef } from "react";
import {
  Animated,
  ActivityIndicator,
  Image,
  StyleSheet,
  Text,
  View,
  Easing,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { colors, spacing, typography } from "../../theme";

export default function SplashScreen() {
  const opacity = useRef(new Animated.Value(0)).current;
  const scale = useRef(new Animated.Value(0.85)).current;
  const translateY = useRef(new Animated.Value(20)).current;

  useEffect(() => {
    const animation = Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
      }),

      Animated.spring(scale, {
        toValue: 1,
        friction: 7,
        tension: 45,
        useNativeDriver: true,
      }),

      Animated.timing(translateY, {
        toValue: 0,
        duration: 800,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]);

    animation.start();

    return () => animation.stop();
  }, [opacity, scale, translateY]);

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        <Animated.View
          style={[
            styles.brand,
            {
              opacity,
              transform: [{ scale }, { translateY }],
            },
          ]}
        >
          <View style={styles.outerCircle}>
            <View style={styles.innerCircle}>
              <Image
                source={require("../../../assets/logo-icon.png")}
                style={styles.logo}
                resizeMode="contain"
                accessibilityLabel="BloodLink logo"
              />
            </View>
          </View>

          <Text style={styles.title}>
            Blood<Text style={styles.highlight}>Link</Text>
          </Text>

          <Text style={styles.subtitle}>
            Every drop counts.
          </Text>
        </Animated.View>
      </View>

      <Animated.View style={[styles.footer, { opacity }]}>
        <ActivityIndicator
          size="small"
          color={colors.primary}
        />

        <Text style={styles.footerText}>
          Connecting people. Saving lives.
        </Text>
      </Animated.View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    paddingHorizontal: spacing.lg,
  },

  content: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },

  brand: {
    alignItems: "center",
  },

  outerCircle: {
    width: 180,
    height: 180,
    borderRadius: 90,
    backgroundColor: colors.primaryLight,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing.lg,
  },

  innerCircle: {
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: "#FEE2E2",
    alignItems: "center",
    justifyContent: "center",
  },

  logo: {
    width: 110,
    height: 110,
  },

  title: {
    fontSize: typography.size.display,
    fontWeight: typography.weight.bold,
    color: colors.text,
    letterSpacing: -1.5,
  },

  highlight: {
    color: colors.primary,
  },

  subtitle: {
    marginTop: spacing.sm,
    fontSize: typography.size.md,
    color: colors.textSecondary,
  },

  footer: {
    alignItems: "center",
    paddingBottom: spacing.xl,
    gap: spacing.lg,
  },

  footerText: {
    fontSize: typography.size.xs,
    color: colors.textMuted,
    textAlign: "center",
  },
});
