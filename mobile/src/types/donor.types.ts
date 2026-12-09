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

export type DistanceBand =
  | "UNDER_2_KM"
  | "2_TO_5_KM"
  | "5_TO_10_KM"
  | "10_TO_20_KM"
  | "20_TO_50_KM"
  | "50_PLUS_KM";

export interface NearbyDonor extends RankedDonor {
  distanceBand: DistanceBand;
}

export interface DonorMapMarker {
  bloodGroup: BloodGroup;
  latitude: number;
  longitude: number;
}

export interface NearbyDonorSearchInput {
  bloodGroup: BloodGroup;
  latitude: number;
  longitude: number;
  radiusKm?: number;
  limit?: number;
}

export interface NearbyDonorSearchResult {
  donors: NearbyDonor[];

  mapMarkers: DonorMapMarker[];

  metadata: {
    requestedBloodGroup: BloodGroup;
    compatibleBloodGroups: BloodGroup[];
    radiusKm: number;
    returned: number;
    limit: number;
  };
}