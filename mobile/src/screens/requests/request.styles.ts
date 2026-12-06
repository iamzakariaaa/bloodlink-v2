import { StyleSheet } from "react-native";
import { colors, spacing, radius } from "../../theme";

export const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },

  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: spacing.lg,
    gap: spacing.sm,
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

  iconButton: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radius.md,
    backgroundColor: colors.primaryLight,
  },

  primaryIconButton: {
    backgroundColor: colors.primary,
  },

  content: {
    padding: spacing.lg,
    gap: spacing.md,
    paddingBottom: spacing.xl,
  },

  tabs: {
    flexDirection: "row",
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: 4,
    gap: 4,
  },

  tab: {
    flex: 1,
    padding: spacing.sm,
    alignItems: "center",
    borderRadius: radius.sm,
  },

  activeTab: {
    backgroundColor: colors.primary,
  },

  tabText: {
    color: colors.textSecondary,
    fontWeight: "600",
    fontSize: 14,
  },

  activeTabText: {
    color: colors.white,
  },

  field: {
    gap: spacing.sm,
  },

  label: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.text,
  },

  input: {
    minHeight: 52,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    color: colors.text,
    fontSize: 15,
    backgroundColor: colors.background,
  },

  textarea: {
    minHeight: 110,
    textAlignVertical: "top",
  },

  inputError: {
    borderColor: colors.error,
  },

  errorText: {
    color: colors.error,
    fontSize: 12,
  },

  options: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
  },

  option: {
    paddingVertical: 10,
    paddingHorizontal: 13,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    alignItems: "center",
  },

  optionSelected: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },

  optionText: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.textSecondary,
  },

  optionTextSelected: {
    color: colors.white,
  },

  groupOption: {
    flexBasis: "22%",
    minHeight: 58,
    justifyContent: "center",
  },

  card: {
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: spacing.md,
    gap: spacing.md,
  },

  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },

  rowBetween: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.sm,
  },

  badge: {
    alignSelf: "flex-start",
    borderRadius: radius.full,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },

  badgeText: {
    fontSize: 11,
    fontWeight: "700",
  },

  sectionTitle: {
    fontSize: 18,
    color: colors.text,
    fontWeight: "700",
  },

  value: {
    fontSize: 16,
    color: colors.text,
    fontWeight: "500",
  },

  divider: {
    height: 1,
    backgroundColor: colors.border,
  },

  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    gap: spacing.md,
    padding: spacing.lg,
  },

  link: {
    color: colors.primary,
    fontWeight: "600",
    fontSize: 14,
  },

  muted: {
    fontSize: 12,
    lineHeight: 18,
    color: colors.textSecondary,
  },

  list: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.lg,
    gap: spacing.md,
  },
});
