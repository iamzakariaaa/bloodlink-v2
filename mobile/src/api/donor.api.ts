import { apiRequest } from "./client";

import type {
  DonorSearchInput,
  DonorSearchResult,
  NearbyDonorSearchInput,
  NearbyDonorSearchResult,
} from "../types/donor.types";

interface ApiResponse<T> {
  success: boolean;
  data: T;
}

export const donorApi = {
  async searchNearby(
    input: NearbyDonorSearchInput,
    token: string
  ) {
    const params = new URLSearchParams({
      bloodGroup: input.bloodGroup,
      latitude: String(input.latitude),
      longitude: String(input.longitude),
      radiusKm: String(input.radiusKm ?? 10),
      limit: String(input.limit ?? 20),
    });

    const response = await apiRequest<
      ApiResponse<NearbyDonorSearchResult>
    >(
      `/donors/nearby?${params.toString()}`,
      { method: "GET" },
      token
    );

    return response.data;
  },

  async search(
    input: DonorSearchInput,
    token: string
  ) {
    const params = new URLSearchParams();

    params.set(
      "bloodGroup",
      input.bloodGroup
    );

    params.set(
      "limit",
      String(input.limit ?? 20)
    );

    if (input.city?.trim()) {
      params.set(
        "city",
        input.city.trim()
      );
    }

    const response = await apiRequest<
      ApiResponse<DonorSearchResult>
    >(
      `/donors/search?${params.toString()}`,
      { method: "GET" },
      token
    );

    return response.data;
  },
};