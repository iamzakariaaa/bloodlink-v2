import type { BloodGroup } from "./profile.types";
import type {
  BloodRequest,
  Pagination,
} from "./bloodRequest.types";

export type DonationResponseStatus =
  | "PENDING"
  | "ACCEPTED"
  | "DECLINED"
  | "WITHDRAWN";

export type DonationStatusUpdate =
  Exclude<DonationResponseStatus, "PENDING">;

export interface DonationResponse {
  id: string;
  requestId: string;
  donorId: string;
  status: DonationResponseStatus;
  message: string | null;
  createdAt: string;
  updatedAt: string;

  donor: {
    id: string;
    fullName: string;

    profile: {
      city: string;
    } | null;

    donorProfile: {
      bloodGroup: BloodGroup;
      isAvailable: boolean;
    } | null;
  };

  request: Pick<
    BloodRequest,
    | "id"
    | "userId"
    | "bloodGroup"
    | "hospital"
    | "city"
    | "urgency"
    | "status"
    | "neededBy"
  >;
}

export interface CreateDonationResponseInput {
  requestId: string;
  message?: string | null;
}

export interface DonationResponseList {
  responses: DonationResponse[];
  pagination: Pagination;
}
