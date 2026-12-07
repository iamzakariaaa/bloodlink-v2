import type { BloodGroup } from "./profile.types";

export type DonorMatchType =
  | "EXACT"
  | "COMPATIBLE";

export interface RankedDonor {
  id: string;
  bloodGroup: BloodGroup;
  city: string;
  matchType: DonorMatchType;
}

export interface DonorSearchInput {
  bloodGroup: BloodGroup;
  city?: string;
  limit?: number;
}

export interface DonorSearchMetadata {
  requestedBloodGroup: BloodGroup;
  compatibleBloodGroups: BloodGroup[];
  city: string | null;
  totalMatched: number;
  returned: number;
  limit: number;
}

export interface DonorSearchResult {
  donors: RankedDonor[];
  metadata: DonorSearchMetadata;
}
