
import { StyleSheet } from "react-native";

import {
  colors,
  spacing,
  radius,
} from "../../theme";

export const styles = StyleSheet.create({
  // SCREEN
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },

  // HEADER
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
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

  headerActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },

  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.primaryLight,
    justifyContent: "center",
    alignItems: "center",
  },

  // NOTIFICATION BELL
  notificationButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.primaryLight,
    justifyContent: "center",
    alignItems: "center",
  },

  notificationBadge: {
    position: "absolute",
    top: -4,
    right: -5,
    minWidth: 20,
    height: 20,
    paddingHorizontal: 4,
    borderRadius: radius.full,
    borderWidth: 2,
    borderColor: colors.background,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },

  notificationBadgeText: {
    color: colors.white,
    fontSize: 10,
    fontWeight: "700",
  },

  // SCROLLABLE CONTENT
  content: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
    paddingBottom: spacing.lg,
    gap: 14,
  },

  // GREETING
  greeting: {
    gap: 4,
  },

  greetingTitle: {
    fontSize: 25,
    fontWeight: "700",
    color: colors.text,
  },

  subtitle: {
    fontSize: 13,
    color: colors.textSecondary,
    lineHeight: 19,
  },

  // HERO BANNER
  hero: {
    backgroundColor: colors.primary,
    borderRadius: radius.lg,
    padding: 16,
    minHeight: 116,
    flexDirection: "row",
    alignItems: "center",
    overflow: "hidden",
  },

  heroCircle: {
    position: "absolute",
    width: 165,
    height: 165,
    borderRadius: 82.5,
    right: -45,
    top: -20,
    backgroundColor: "rgba(255,255,255,0.1)",
  },

  heroContent: {
    flex: 1,
    gap: 4,
    zIndex: 1,
  },

  heroTitle: {
    color: colors.white,
    fontSize: 21,
    fontWeight: "700",
  },

  heroDescription: {
    color: colors.primaryLight,
    fontSize: 12,
    lineHeight: 18,
  },

  heroButton: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: colors.white,
    borderRadius: radius.sm,
    minHeight: 44,
    paddingVertical: 8,
    paddingHorizontal: 11,
    marginTop: 5,
  },

  heroButtonText: {
    color: colors.primary,
    fontWeight: "600",
    fontSize: 12,
  },

  heroIcon: {
    width: 70,
    alignItems: "center",
    justifyContent: "center",
  },

  // DONOR AVAILABILITY
  statusCard: {
    flexDirection: "row",
    alignItems: "center",
    padding: 12,
    gap: 12,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
  },

  bloodGroupBadge: {
    width: 48,
    height: 48,
    borderRadius: radius.md,
    backgroundColor: colors.primaryLight,
    alignItems: "center",
    justifyContent: "center",
  },

  bloodGroupText: {
    fontSize: 20,
    fontWeight: "700",
    color: colors.primary,
  },

  statusContent: {
    flex: 1,
    gap: 4,
  },

  statusTitle: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.text,
  },

  statusDescription: {
    fontSize: 12,
    lineHeight: 17,
    color: colors.textSecondary,
  },

  // QUICK ACTIONS
  actionGrid: {
    flexDirection: "row",
    gap: 12,
  },

  actionCard: {
    flex: 1,
    minHeight: 62,
    flexDirection: "row",
    alignItems: "center",
    padding: 10,
    gap: 8,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    backgroundColor: colors.background,
  },

  actionIcon: {
    width: 36,
    height: 36,
    borderRadius: radius.sm,
    backgroundColor: colors.primaryLight,
    justifyContent: "center",
    alignItems: "center",
  },

  actionTitle: {
    flexShrink: 1,
    fontSize: 13,
    fontWeight: "600",
    color: colors.text,
  },

  // SECTION HEADINGS
  sectionTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: colors.text,
  },

  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.sm,
  },

  link: {
    fontSize: 13,
    fontWeight: "600",
    color: colors.primary,
  },

  // EMPTY AND ERROR STATES
  emptyCard: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
  },

  // INTERACTION
  pressed: {
    opacity: 0.7,
  },
});
