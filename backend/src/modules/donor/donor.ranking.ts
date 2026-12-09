import type {
  BloodGroup,
} from "../../generated/prisma/enums.js";

export interface DonorCandidate {
  id: string;
  bloodGroup: BloodGroup;
  city: string;
}

export interface RankedDonor
  extends DonorCandidate {
  matchType: "EXACT" | "COMPATIBLE";
}

export interface NearbyDonorCandidate extends DonorCandidate {
  distanceMeters: number;
  mapLatitude: number;
  mapLongitude: number;
}

export interface RankedNearbyDonor
  extends NearbyDonorCandidate {
  matchType: "EXACT" | "COMPATIBLE";
}

export function rankDonor(
  donor: DonorCandidate,
  requestedBloodGroup: BloodGroup
): RankedDonor {
  return {
    ...donor,

    matchType:
      donor.bloodGroup === requestedBloodGroup
        ? "EXACT"
        : "COMPATIBLE",
  };
}

export function compareDonors(
  a: RankedDonor,
  b: RankedDonor
): number {
  // Exact blood group matches first.
  const aRank =
    a.matchType === "EXACT" ? 0 : 1;

  const bRank =
    b.matchType === "EXACT" ? 0 : 1;

  if (aRank !== bRank) {
    return aRank - bRank;
  }


  // Deterministic tie-breaking.
  if (a.id < b.id) return -1;
  if (a.id > b.id) return 1;

  return 0;
}

export function compareNearbyDonors(
  a: RankedNearbyDonor,
  b: RankedNearbyDonor
): number {
  const aRank =
    a.matchType === "EXACT" ? 0 : 1;

  const bRank =
    b.matchType === "EXACT" ? 0 : 1;

  if (aRank !== bRank) {
    return aRank - bRank;
  }

  if (a.distanceMeters !== b.distanceMeters) {
    return a.distanceMeters - b.distanceMeters;
  }

  // Deterministic tie-breaking.
  if (a.id < b.id) return -1;
  if (a.id > b.id) return 1;

  return 0;
}

export function rankNearbyDonor(
  candidate: NearbyDonorCandidate,
  requestedBloodGroup: BloodGroup
): RankedNearbyDonor {
  return {
    ...candidate,

    matchType:
      candidate.bloodGroup === requestedBloodGroup
        ? "EXACT"
        : "COMPATIBLE",
  }
}