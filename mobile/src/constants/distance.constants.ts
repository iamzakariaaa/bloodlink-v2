import type {
  DistanceBand,
} from "../types/donor.types";

export const DISTANCE_LABELS: Record<
  DistanceBand,
  string
> = {
  UNDER_2_KM: "Under 2 km",
  "2_TO_5_KM": "2–5 km",
  "5_TO_10_KM": "5–10 km",
  "10_TO_20_KM": "10–20 km",
  "20_TO_50_KM": "20–50 km",
  "50_PLUS_KM": "50+ km",
};

export const SEARCH_RADII = [
  5,
  10,
  20,
  50,
  100,
] as const;