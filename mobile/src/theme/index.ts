export const colors = {
  primary: "#DC2626",
  primaryDark: "#B91C1C",
  primaryLight: "#FEF2F2",

  background: "#FFFFFF",
  surface: "#F8FAFC",
  border: "#E5E7EB",

  text: "#111827",
  textSecondary: "#6B7280",
  textMuted: "#9CA3AF",

  success: "#16A34A",
  warning: "#F59E0B",
  error: "#DC2626",

  white: "#FFFFFF",
  black: "#000000",
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
} as const;

export const radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  full: 999,
} as const;

export const typography = {
  size: {
    xs: 12,
    sm: 14,
    md: 16,
    lg: 20,
    xl: 24,
    xxl: 32,
    display: 40,
  },
  weight: {
    regular: "400",
    medium: "500",
    semibold: "600",
    bold: "700",
  },
} as const;