import { apiRequest } from "./client";

import type {
  Coordinates,
  DonorLocation,
  SavedDonorLocation,
  RemoveLocationResult,
} from "../types/location.types";

interface ApiResponse<T> {
  success: boolean;
  data: T;
}

export const donorLocationApi = {
  async getLocation(token: string) {
    const response = await apiRequest<
      ApiResponse<DonorLocation | null>
    >(
      "/donors/location",
      { method: "GET" },
      token
    );

    return response.data;
  },

  async upsertLocation(
    input: Coordinates,
    token: string
  ) {
    const response = await apiRequest<
      ApiResponse<SavedDonorLocation>
    >(
      "/donors/location",
      {
        method: "PUT",
        body: JSON.stringify(input),
      },
      token
    );

    return response.data;
  },

  async removeLocation(token: string) {
    const response = await apiRequest<
      ApiResponse<RemoveLocationResult>
    >(
      "/donors/location",
      { method: "DELETE" },
      token
    );

    return response.data;
  },
};