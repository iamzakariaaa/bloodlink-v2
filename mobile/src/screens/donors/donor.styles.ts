import { StyleSheet } from "react-native";

import {
  colors,
  spacing,
  radius,
} from "../../theme";

export const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },

  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    padding: spacing.lg,
  },

  backButton: {
    width: 44,
    height: 44,
    borderRadius: radius.md,
    backgroundColor: colors.primaryLight,
    alignItems: "center",
    justifyContent: "center",
  },

  title: {
    fontSize: 25,
    fontWeight: "700",
    color: colors.text,
  },

  subtitle: {
    fontSize: 14,
    lineHeight: 21,
    color: colors.textSecondary,
  },

  content: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xl,
    gap: spacing.md,
  },

  form: {
    gap: spacing.lg,
    paddingBottom: spacing.md,
  },

  field: {
    gap: spacing.sm,
  },

  label: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.text,
  },

  bloodGroupGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    rowGap: spacing.sm,
  },

  bloodGroupCard: {
    width: "23%",
    minHeight: 75,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: colors.primaryLight,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 4,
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

  selectedText: {
    color: colors.white,
  },

  inputContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    minHeight: 54,
  },

  input: {
    flex: 1,
    fontSize: 15,
    color: colors.text,
    paddingVertical: spacing.sm,
  },

  options: {
    flexDirection: "row",
    gap: spacing.sm,
  },

  option: {
    flex: 1,
    padding: spacing.md,
    alignItems: "center",
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
  },

  optionSelected: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },

  optionText: {
    color: colors.textSecondary,
    fontSize: 14,
    fontWeight: "600",
  },

  disclaimer: {
    backgroundColor: colors.surface,
    padding: spacing.md,
    borderRadius: radius.md,
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.sm,
  },

  caption: {
    flex: 1,
    fontSize: 12,
    lineHeight: 19,
    color: colors.textSecondary,
  },

  resultsHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: spacing.sm,
  },

  sectionTitle: {
    fontSize: 19,
    fontWeight: "700",
    color: colors.text,
  },

  count: {
    fontSize: 13,
    color: colors.textSecondary,
  },

  summary: {
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
  },

  summaryText: {
    color: colors.textSecondary,
    fontSize: 13,
    lineHeight: 20,
  },

  compatibleGroups: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
  },

  compatibleBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radius.sm,
    backgroundColor: colors.primaryLight,
  },

  compatibleText: {
    color: colors.primary,
    fontWeight: "600",
    fontSize: 13,
  },

  divider: {
    height: 1,
    backgroundColor: colors.border,
  },

  error: {
    fontSize: 13,
    color: colors.error,
  },

  loading: {
    padding: spacing.xl,
    alignItems: "center",
    gap: spacing.md,
  },
});
