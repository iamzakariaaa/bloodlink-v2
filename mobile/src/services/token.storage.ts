import * as SecureStore from "expo-secure-store";

const REFRESH_TOKEN_KEY = "bloodlink.refresh_token";

export const tokenStorage = {
  async save(refreshToken: string): Promise<void> {
    await SecureStore.setItemAsync(
      REFRESH_TOKEN_KEY,
      refreshToken
    );
  },

  async get(): Promise<string | null> {
    return SecureStore.getItemAsync(
      REFRESH_TOKEN_KEY
    );
  },

  async clear(): Promise<void> {
    await SecureStore.deleteItemAsync(
      REFRESH_TOKEN_KEY
    );
  },
};