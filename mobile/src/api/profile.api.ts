import { apiRequest } from "./client";

import type {
  UserProfile,
  Profile,
  DonorProfile,
  ProfileInput,
  DonorProfileInput,
} from "../types/profile.types";

interface ApiResponse<T> {
  success: boolean;
  data: T;
}

export const profileApi = {
  async getMe(token: string) {
    const response = await apiRequest<
      ApiResponse<UserProfile>
    >(
      "/profile/me",
      { method: "GET" },
      token
    );

    return response.data;
  },

  async updateProfile(
    input: ProfileInput,
    token: string
  ) {
    const response = await apiRequest<
      ApiResponse<Profile>
    >(
      "/profile/me",
      {
        method: "PUT",
        body: JSON.stringify(input),
      },
      token
    );

    return response.data;
  },

  async updateDonor(
    input: DonorProfileInput,
    token: string
  ) {
    const response = await apiRequest<
      ApiResponse<DonorProfile>
    >(
      "/profile/donor",
      {
        method: "PUT",
        body: JSON.stringify(input),
      },
      token
    );

    return response.data;
  },

  async updateAvailability(
    isAvailable: boolean,
    token: string
  ) {
    const response = await apiRequest<
      ApiResponse<{ isAvailable: boolean }>
    >(
      "/profile/donor/availability",
      {
        method: "PATCH",
        body: JSON.stringify({ isAvailable }),
      },
      token
    );

    return response.data;
  },

  async removeDonor(token: string) {
    await apiRequest<{
      success: boolean;
      message: string;
    }>(
      "/profile/donor",
      { method: "DELETE" },
      token
    );
  },
};
