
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
    justifyContent: "space-between",
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },

  brand: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },

  brandText: {
    fontSize: 23,
    fontWeight: "700",
    color: colors.primary,
  },

  avatar: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: colors.primaryLight,
    justifyContent: "center",
    alignItems: "center",
  },

  content: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xl,
    gap: spacing.lg,
  },

  greeting: {
    gap: 5,
  },

  welcome: {
    fontSize: 14,
    color: colors.textSecondary,
  },

  greetingTitle: {
    fontSize: 30,
    fontWeight: "700",
    color: colors.text,
  },

  subtitle: {
    fontSize: 14,
    color: colors.textSecondary,
    lineHeight: 21,
  },

  hero: {
    backgroundColor: colors.primary,
    borderRadius: radius.xl,
    padding: spacing.lg,
    minHeight: 180,
    flexDirection: "row",
    alignItems: "center",
    overflow: "hidden",
  },

  heroCircle: {
    position: "absolute",
    width: 220,
    height: 220,
    borderRadius: 110,
    right: -70,
    top: -25,
    backgroundColor: "rgba(255,255,255,0.1)",
  },

  heroContent: {
    flex: 1,
    gap: spacing.sm,
    zIndex: 1,
  },

  heroTitle: {
    color: colors.white,
    fontSize: 25,
    fontWeight: "700",
  },

  heroDescription: {
    color: colors.primaryLight,
    fontSize: 14,
    lineHeight: 21,
  },

  heroButton: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: colors.white,
    borderRadius: radius.md,
    paddingVertical: 11,
    paddingHorizontal: 12,
    marginTop: spacing.sm,
  },

  heroButtonText: {
    color: colors.primary,
    fontWeight: "600",
    fontSize: 13,
  },

  heroIcon: {
    width: 85,
    alignItems: "center",
    justifyContent: "center",
  },

  statusCard: {
    flexDirection: "row",
    alignItems: "center",
    padding: spacing.md,
    gap: spacing.sm,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
  },

  bloodGroupBadge: {
    width: 55,
    height: 64,
    borderRadius: radius.md,
    backgroundColor: colors.primaryLight,
    alignItems: "center",
    justifyContent: "center",
    gap: 3,
  },

  bloodGroupText: {
    fontSize: 16,
    fontWeight: "700",
    color: colors.primary,
  },

  statusContent: {
    flex: 1,
    gap: 5,
  },

  statusTitle: {
    fontSize: 15,
    fontWeight: "600",
    color: colors.text,
  },

  statusDescription: {
    fontSize: 12,
    color: colors.textSecondary,
    lineHeight: 18,
  },

  sectionTitle: {
    fontSize: 19,
    fontWeight: "700",
    color: colors.text,
  },

  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },

  actionGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    rowGap: spacing.md,
  },

  actionCard: {
    width: "48%",
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    gap: spacing.sm,
    backgroundColor: colors.background,
  },

  actionIcon: {
    width: 46,
    height: 46,
    borderRadius: radius.md,
    backgroundColor: colors.primaryLight,
    justifyContent: "center",
    alignItems: "center",
  },

  actionTitle: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.text,
  },

  actionDescription: {
    fontSize: 12,
    lineHeight: 17,
    color: colors.textSecondary,
  },

  pressed: {
    opacity: 0.7,
  },

  link: {
    fontSize: 13,
    fontWeight: "600",
    color: colors.primary,
  },

  emptyCard: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
  },
});
