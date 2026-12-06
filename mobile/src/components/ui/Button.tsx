import { useRef } from "react";
import {
  Animated,
  Pressable,
  StyleSheet,
  Text,
  ActivityIndicator,
} from "react-native";
import { colors, radius, typography } from "../../theme";

interface ButtonProps {
  title: string;
  onPress: () => void;
  variant?: "primary" | "outline";
  disabled?: boolean;
  loading?: boolean;
}

export default function Button({
  title,
  onPress,
  variant = "primary",
  disabled = false,
  loading = false,
}: ButtonProps) {
  const scale = useRef(new Animated.Value(1)).current;

  const animateScale = (value: number) => {
    Animated.spring(scale, {
      toValue: value,
      speed: 35,
      bounciness: 0,
      useNativeDriver: true,
    }).start();
  };

  const isOutline = variant === "outline";
  const isDisabled = disabled || loading;

  return (
    <Animated.View
      style={{ transform: [{ scale }] }}
    >
      <Pressable
        onPress={onPress}
        onPressIn={() => animateScale(0.97)}
        onPressOut={() => animateScale(1)}
        disabled={isDisabled}
        accessibilityRole="button"
        accessibilityState={{
          disabled: isDisabled,
          busy: loading,
        }}
        style={[
          styles.button,
          isOutline && styles.outline,
          isDisabled && styles.disabled,
        ]}
      >
        {loading ? (
          <ActivityIndicator
            color={isOutline ? colors.primary : colors.white}
          />
        ) : (
          <Text
            style={[
              styles.title,
              isOutline && styles.outlineTitle,
            ]}
          >
            {title}
          </Text>
        )}
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 56,
    borderRadius: radius.lg,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 20,
    paddingVertical: 14,
  },
  outline: {
    backgroundColor: colors.white,
    borderWidth: 1.5,
    borderColor: colors.border,
  },
  title: {
    color: colors.white,
    fontSize: typography.size.md,
    fontWeight: typography.weight.semibold,
  },
  outlineTitle: {
    color: colors.primary,
  },
  disabled: {
    opacity: 0.5,
  },
});
