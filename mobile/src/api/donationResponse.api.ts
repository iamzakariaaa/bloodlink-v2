import { apiRequest } from "./client";

import type {
  DonationResponse,
  DonationResponseList,
  CreateDonationResponseInput,
  DonationStatusUpdate,
} from "../types/donationResponse.types";

interface ApiResponse<T> {
  success: boolean;
  data: T;
}

export const donationResponseApi = {
  async create(
    input: CreateDonationResponseInput,
    token: string
  ) {
    const response = await apiRequest<
      ApiResponse<DonationResponse>
    >(
      "/responses",
      {
        method: "POST",
        body: JSON.stringify(input),
      },
      token
    );

    return response.data;
  },

  async listMine(
    page: number,
    token: string
  ) {
    const response = await apiRequest<
      ApiResponse<DonationResponseList>
    >(
      `/responses/mine?page=${page}&limit=20`,
      { method: "GET" },
      token
    );

    return response.data;
  },

  async listByRequest(
    requestId: string,
    page: number,
    token: string
  ) {
    const response = await apiRequest<
      ApiResponse<DonationResponseList>
    >(
      `/responses/request/${requestId}?page=${page}&limit=20`,
      { method: "GET" },
      token
    );

    return response.data;
  },

  async getMyResponse(
    requestId: string,
    token: string
  ) {
    const response = await apiRequest<
      ApiResponse<DonationResponse | null>
    >(
      `/responses/request/${requestId}/mine`,
      { method: "GET" },
      token
    );

    return response.data;
  },

  async updateStatus(
    responseId: string,
    status: DonationStatusUpdate,
    token: string
  ) {
    const response = await apiRequest<
      ApiResponse<DonationResponse>
    >(
      `/responses/${responseId}/status`,
      {
        method: "PATCH",
        body: JSON.stringify({ status }),
      },
      token
    );

    return response.data;
  },
};
