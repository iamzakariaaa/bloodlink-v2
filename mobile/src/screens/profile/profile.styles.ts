import { StyleSheet } from "react-native";
import { colors, spacing, radius } from "../../theme";

export const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },

  keyboard: {
    flex: 1,
  },

  content: {
    flexGrow: 1,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
    paddingBottom: spacing.xl,
    gap: spacing.lg,
  },

  stepText: {
    fontSize: 12,
    fontWeight: "600",
    letterSpacing: 1,
    color: colors.primary,
  },

  progress: {
    flexDirection: "row",
    gap: spacing.sm,
  },

  progressBar: {
    flex: 1,
    height: 4,
    borderRadius: radius.full,
    backgroundColor: colors.primaryLight,
  },

  progressActive: {
    backgroundColor: colors.primary,
  },

  header: {
    alignItems: "center",
    gap: spacing.sm,
    paddingVertical: spacing.md,
  },

  iconContainer: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: colors.primaryLight,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: spacing.sm,
  },

  title: {
    fontSize: 28,
    fontWeight: "700",
    color: colors.text,
    textAlign: "center",
  },

  subtitle: {
    color: colors.textSecondary,
    fontSize: 15,
    lineHeight: 22,
    textAlign: "center",
  },

  form: {
    gap: spacing.md,
  },

  field: {
    gap: spacing.sm,
  },

  label: {
    color: colors.text,
    fontSize: 14,
    fontWeight: "600",
  },

  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    minHeight: 54,
    paddingHorizontal: spacing.md,
    color: colors.text,
    backgroundColor: colors.background,
    fontSize: 16,
  },

  disabledInput: {
    backgroundColor: colors.surface,
    color: colors.textSecondary,
  },

  error: {
    color: colors.error,
    fontSize: 12,
  },

  inputError: {
    borderColor: colors.error,
  },

  bloodGroupGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    rowGap: spacing.sm,
  },

  bloodGroupCard: {
    width: "23%",
    minHeight: 76,
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    backgroundColor: colors.primaryLight,
  },

  bloodGroupSelected: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },

  bloodGroupText: {
    color: colors.primary,
    fontSize: 18,
    fontWeight: "700",
  },

  bloodGroupTextSelected: {
    color: colors.white,
  },

  availabilityCard: {
    flexDirection: "row",
    alignItems: "center",
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    gap: spacing.sm,
  },

  availabilityContent: {
    flex: 1,
    gap: 4,
  },

  caption: {
    fontSize: 12,
    color: colors.textSecondary,
    lineHeight: 18,
  },

  footer: {
    gap: spacing.md,
    marginTop: "auto",
    paddingTop: spacing.md,
  },

  privacy: {
    color: colors.textMuted,
    fontSize: 12,
    textAlign: "center",
    lineHeight: 18,
  },
});
