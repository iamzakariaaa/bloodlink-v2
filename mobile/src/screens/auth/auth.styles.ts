
import { StyleSheet } from "react-native";
import { colors, spacing, typography } from "../../theme";

export const authStyles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  keyboardContainer: {
    flex: 1,
  },
  content: {
    flexGrow: 1,
    justifyContent: "center",
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.lg,
  },
  brand: {
    alignItems: "center",
    marginBottom: spacing.xl,
  },
  logo: {
    width: 78,
    height: 78,
    marginBottom: spacing.sm,
  },
  brandName: {
    fontSize: 28,
    fontWeight: typography.weight.bold,
    color: colors.text,
    letterSpacing: -1,
  },
  accent: {
    color: colors.primary,
  },
  header: {
    marginBottom: spacing.xl,
    gap: spacing.sm,
  },
  title: {
    fontSize: typography.size.xxl,
    fontWeight: typography.weight.bold,
    color: colors.text,
    letterSpacing: -1,
  },
  subtitle: {
    fontSize: typography.size.md,
    color: colors.textSecondary,
    lineHeight: 24,
  },
  form: {
    gap: 18,
  },
  actions: {
    marginTop: spacing.lg,
    gap: spacing.md,
  },
  footer: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    flexWrap: "wrap",
    gap: spacing.xs,
    marginTop: spacing.lg,
  },
  footerText: {
    color: colors.textSecondary,
    fontSize: typography.size.sm,
  },
  link: {
    color: colors.primary,
    fontSize: typography.size.sm,
    fontWeight: typography.weight.semibold,
  },
});
