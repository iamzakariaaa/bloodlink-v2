import { apiRequest } from "./client";

import type {
  DonorSearchInput,
  DonorSearchResult,
} from "../types/donor.types";

interface ApiResponse<T> {
  success: boolean;
  data: T;
}

export const donorApi = {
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
