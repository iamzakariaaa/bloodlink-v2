import type { BloodGroup } from "./profile.types";

export type RequestUrgency =
  | "NORMAL"
  | "URGENT"
  | "CRITICAL";

export type RequestStatus =
  | "OPEN"
  | "FULFILLED"
  | "CANCELLED"
  | "EXPIRED";

export interface BloodRequest {
  id: string;
  userId: string;
  patientName: string;
  bloodGroup: BloodGroup;
  unitsNeeded: number;
  hospital: string;
  city: string;
  latitude: number | null;
  longitude: number | null;
  description: string | null;
  urgency: RequestUrgency;
  status: RequestStatus;
  neededBy: string;
  createdAt: string;
  updatedAt: string;

  user: {
    id: string;
    fullName: string;
  };
}

export interface CreateBloodRequestInput {
  patientName: string;
  bloodGroup: BloodGroup;
  unitsNeeded: number;
  hospital: string;
  city: string;
  latitude?: number;
  longitude?: number;
  description?: string | null;
  urgency: RequestUrgency;
  neededBy: string;
}

export type UpdateBloodRequestInput =
  Partial<
    Omit<
      CreateBloodRequestInput,
      "latitude" | "longitude"
    >
  >;

export interface RequestFilters {
  bloodGroup?: BloodGroup;
  urgency?: RequestUrgency;
  city?: string;
  page?: number;
  limit?: number;
}

export interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface BloodRequestList {
  requests: BloodRequest[];
  pagination: Pagination;
}
