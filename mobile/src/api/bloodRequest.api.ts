import { apiRequest } from "./client";

import type {
  BloodRequest,
  BloodRequestList,
  RequestFilters,
  CreateBloodRequestInput,
  UpdateBloodRequestInput,
} from "../types/bloodRequest.types";

interface ApiResponse<T> {
  success: boolean;
  data: T;
}

function buildQuery(filters: RequestFilters) {
  const params = new URLSearchParams();

  Object.entries(filters).forEach(([key, value]) => {
    if (
      value !== undefined &&
      value !== null &&
      value !== ""
    ) {
      params.set(key, String(value));
    }
  });

  const query = params.toString();

  return query ? `?${query}` : "";
}

export const bloodRequestApi = {
  async list(
    filters: RequestFilters,
    token: string
  ) {
    const response = await apiRequest<
      ApiResponse<BloodRequestList>
    >(
      `/requests${buildQuery(filters)}`,
      { method: "GET" },
      token
    );

    return response.data;
  },

  async listMine(
    filters: RequestFilters,
    token: string
  ) {
    const response = await apiRequest<
      ApiResponse<BloodRequestList>
    >(
      `/requests/mine${buildQuery(filters)}`,
      { method: "GET" },
      token
    );

    return response.data;
  },

  async getById(id: string, token: string) {
    const response = await apiRequest<
      ApiResponse<BloodRequest>
    >(
      `/requests/${id}`,
      { method: "GET" },
      token
    );

    return response.data;
  },

  async create(
    input: CreateBloodRequestInput,
    token: string
  ) {
    const response = await apiRequest<
      ApiResponse<BloodRequest>
    >(
      "/requests",
      {
        method: "POST",
        body: JSON.stringify(input),
      },
      token
    );

    return response.data;
  },

  async update(
    id: string,
    input: UpdateBloodRequestInput,
    token: string
  ) {
    const response = await apiRequest<
      ApiResponse<BloodRequest>
    >(
      `/requests/${id}`,
      {
        method: "PATCH",
        body: JSON.stringify(input),
      },
      token
    );

    return response.data;
  },

  async updateStatus(
    id: string,
    status: "FULFILLED" | "CANCELLED",
    token: string
  ) {
    const response = await apiRequest<
      ApiResponse<BloodRequest>
    >(
      `/requests/${id}/status`,
      {
        method: "PATCH",
        body: JSON.stringify({ status }),
      },
      token
    );

    return response.data;
  },
};
