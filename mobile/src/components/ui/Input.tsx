import {
  forwardRef,
  useState,
  type ComponentRef,
} from "react";

import {
  View,
  Text,
  TextInput,
  Pressable,
  StyleSheet,
  type TextInputProps,
} from "react-native";

import { Ionicons } from "@expo/vector-icons";
import { colors, spacing, radius, typography } from "../../theme";

interface InputProps extends TextInputProps {
  label: string;
  error?: string;
  icon?: keyof typeof Ionicons.glyphMap;
  password?: boolean;
}

type InputRef = ComponentRef<typeof TextInput>;

const Input = forwardRef<InputRef, InputProps>(
  function Input(
    {
      label,
      error,
      icon,
      password = false,
      onFocus,
      onBlur,
      style,
      ...props
    },
    ref
  ) {
    const [focused, setFocused] = useState(false);
    const [passwordVisible, setPasswordVisible] = useState(false);

    const borderColor = error
      ? colors.error
      : focused
        ? colors.primary
        : colors.border;

    return (
      <View style={styles.container}>
        <Text style={styles.label}>{label}</Text>

        <View
          style={[
            styles.inputContainer,
            {
              borderColor,
              backgroundColor: focused
                ? colors.white
                : colors.surface,
            },
          ]}
        >
          {icon && (
            <Ionicons
              name={icon}
              size={20}
              color={
                error
                  ? colors.error
                  : focused
                    ? colors.primary
                    : colors.textMuted
              }
            />
          )}

          <TextInput
            {...props}
            ref={ref}
            style={[styles.input, style]}
            accessibilityLabel={label}
            placeholderTextColor={colors.textMuted}
            selectionColor={colors.primary}
            secureTextEntry={
              password
                ? !passwordVisible
                : props.secureTextEntry
            }
            onFocus={(event) => {
              setFocused(true);
              onFocus?.(event);
            }}
            onBlur={(event) => {
              setFocused(false);
              onBlur?.(event);
            }}
          />

          {password && (
            <Pressable
              onPress={() =>
                setPasswordVisible((previous) => !previous)
              }
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel={
                passwordVisible
                  ? "Hide password"
                  : "Show password"
              }
            >
              <Ionicons
                name={
                  passwordVisible
                    ? "eye-off-outline"
                    : "eye-outline"
                }
                size={22}
                color={colors.textSecondary}
              />
            </Pressable>
          )}
        </View>

        {error && (
          <View style={styles.errorContainer}>
            <Ionicons
              name="alert-circle-outline"
              size={15}
              color={colors.error}
            />

            <Text style={styles.errorText}>
              {error}
            </Text>
          </View>
        )}
      </View>
    );
  }
);

export default Input;

const styles = StyleSheet.create({
  container: {
    gap: spacing.sm,
  },

  label: {
    fontSize: typography.size.sm,
    fontWeight: typography.weight.semibold,
    color: colors.text,
  },

  inputContainer: {
    minHeight: 56,
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1.5,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    gap: 12,
  },

  input: {
    flex: 1,
    minHeight: 54,
    color: colors.text,
    fontSize: typography.size.md,
    paddingVertical: 12,
  },

  errorContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
  },

  errorText: {
    flex: 1,
    color: colors.error,
    fontSize: typography.size.xs,
  },
});
