import type {
  RequestUrgency,
  RequestStatus,
} from "../types/bloodRequest.types";

export const URGENCY_OPTIONS = [
  {
    value: "NORMAL",
    label: "Normal",
    color: "#16A34A",
    background: "#F0FDF4",
  },
  {
    value: "URGENT",
    label: "Urgent",
    color: "#D97706",
    background: "#FFFBEB",
  },
  {
    value: "CRITICAL",
    label: "Critical",
    color: "#DC2626",
    background: "#FEF2F2",
  },
] as const satisfies readonly {
  value: RequestUrgency;
  label: string;
  color: string;
  background: string;
}[];

export const STATUS_CONFIG: Record<
  RequestStatus,
  { label: string; color: string; background: string }
> = {
  OPEN: {
    label: "Open",
    color: "#16A34A",
    background: "#F0FDF4",
  },
  FULFILLED: {
    label: "Fulfilled",
    color: "#2563EB",
    background: "#EFF6FF",
  },
  CANCELLED: {
    label: "Cancelled",
    color: "#6B7280",
    background: "#F3F4F6",
  },
  EXPIRED: {
    label: "Expired",
    color: "#D97706",
    background: "#FFFBEB",
  },
};
