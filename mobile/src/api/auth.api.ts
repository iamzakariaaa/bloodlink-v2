import { apiRequest } from "./client";

import type {
  User,
  AuthSession,
  LoginInput,
  RegisterInput,
} from "../types/auth.types";

interface ApiResponse<T> {
  success: boolean;
  data: T;
}

export const authApi = {
  async register(input: RegisterInput) {
    const response = await apiRequest<
      ApiResponse<AuthSession>
    >("/auth/register", {
      method: "POST",
      body: JSON.stringify(input),
    });

    return response.data;
  },

  async login(input: LoginInput) {
    const response = await apiRequest<
      ApiResponse<AuthSession>
    >("/auth/login", {
      method: "POST",
      body: JSON.stringify(input),
    });

    return response.data;
  },

  async refresh(refreshToken: string) {
    const response = await apiRequest<
      ApiResponse<AuthSession>
    >("/auth/refresh", {
      method: "POST",
      body: JSON.stringify({ refreshToken }),
    });

    return response.data;
  },

  async me(accessToken: string) {
    const response = await apiRequest<
      ApiResponse<User>
    >(
      "/auth/me",
      { method: "GET" },
      accessToken
    );

    return response.data;
  },

  async logout(accessToken: string) {
    await apiRequest<{
      success: boolean;
      message: string;
    }>(
      "/auth/logout",
      { method: "POST" },
      accessToken
    );
  },
};
