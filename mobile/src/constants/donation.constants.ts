import type {
  DonationResponseStatus,
} from "../types/donationResponse.types";

export const DONATION_STATUS_CONFIG: Record<
  DonationResponseStatus,
  {
    label: string;
    color: string;
    background: string;
  }
> = {
  PENDING: {
    label: "Pending",
    color: "#D97706",
    background: "#FFFBEB",
  },

  ACCEPTED: {
    label: "Accepted",
    color: "#16A34A",
    background: "#F0FDF4",
  },

  DECLINED: {
    label: "Declined",
    color: "#DC2626",
    background: "#FEF2F2",
  },

  WITHDRAWN: {
    label: "Withdrawn",
    color: "#6B7280",
    background: "#F3F4F6",
  },
};
