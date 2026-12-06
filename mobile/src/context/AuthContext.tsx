import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";

import type { ReactNode } from "react";

import { authApi } from "../api/auth.api";
import { ApiError } from "../api/client";
import { tokenStorage } from "../services/token.storage";

import type {
  User,
  AuthSession,
  LoginInput,
  RegisterInput,
} from "../types/auth.types";

interface AuthContextValue {
  user: User | null;
  accessToken: string | null;
  isInitializing: boolean;
  initializationError: string | null;

  login: (input: LoginInput) => Promise<void>;
  register: (input: RegisterInput) => Promise<void>;
  logout: () => Promise<void>;
  restoreSession: () => Promise<void>;
  refreshSession: () => Promise<string>;

  authenticatedRequest: <T>(
    request: (token: string) => Promise<T>
  ) => Promise<T>;
}

const AuthContext = createContext<AuthContextValue | null>(
  null
);

export function AuthProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [session, setSession] =
    useState<AuthSession | null>(null);

  const [isInitializing, setIsInitializing] =
    useState(true);

  const [initializationError, setInitializationError] =
    useState<string | null>(null);

  const sessionRef = useRef<AuthSession | null>(null);

  const refreshPromise =
    useRef<Promise<string> | null>(null);

  const restorePromise =
    useRef<Promise<void> | null>(null);

  const loggingOut = useRef(false);

  async function saveSession(newSession: AuthSession) {
    await tokenStorage.save(newSession.refreshToken);

    sessionRef.current = newSession;
    setSession(newSession);
  }

  async function clearSession() {
    await tokenStorage.clear();

    sessionRef.current = null;
    setSession(null);
  }

  function refreshSession(): Promise<string> {
    if (loggingOut.current) {
      return Promise.reject(
        new ApiError(401, "Logging out")
      );
    }

    if (refreshPromise.current) {
      return refreshPromise.current;
    }

    const promise = (async () => {
      const refreshToken =
        sessionRef.current?.refreshToken ??
        (await tokenStorage.get());

      if (!refreshToken) {
        throw new ApiError(401, "No active session");
      }

      try {
        const result = await authApi.refresh(refreshToken);

        await saveSession(result);

        return result.accessToken;
      } catch (error) {
        if (
          error instanceof ApiError &&
          error.status === 401
        ) {
          await clearSession();
        }

        throw error;
      }
    })().finally(() => {
      refreshPromise.current = null;
    });

    refreshPromise.current = promise;

    return promise;
  }

  function restoreSession(): Promise<void> {
    if (restorePromise.current) {
      return restorePromise.current;
    }

    setIsInitializing(true);
    setInitializationError(null);

    const promise = (async () => {
      try {
        const refreshToken = await tokenStorage.get();

        if (refreshToken) {
          await refreshSession();
        }
      } catch (error) {
        if (
          !(error instanceof ApiError) ||
          error.status !== 401
        ) {
          setInitializationError(
            "Unable to restore your session. Please try again."
          );
        }
      }
    })().finally(() => {
      setIsInitializing(false);
      restorePromise.current = null;
    });

    restorePromise.current = promise;

    return promise;
  }

  useEffect(() => {
    void restoreSession();
  }, []);

  async function login(input: LoginInput) {
    const result = await authApi.login(input);

    await saveSession(result);
  }

  async function register(input: RegisterInput) {
    const result = await authApi.register(input);

    await saveSession(result);
  }

  async function authenticatedRequest<T>(
    request: (token: string) => Promise<T>
  ): Promise<T> {
    if (loggingOut.current) {
      throw new ApiError(401, "Logging out");
    }

    const token =
      sessionRef.current?.accessToken ??
      (await refreshSession());

    try {
      return await request(token);
    } catch (error) {
      if (
        !(error instanceof ApiError) ||
        error.status !== 401
      ) {
        throw error;
      }

      const currentToken =
        sessionRef.current?.accessToken;

      const newToken =
        currentToken && currentToken !== token
          ? currentToken
          : await refreshSession();

      if (loggingOut.current) {
        throw new ApiError(401, "Logging out");
      }

      return request(newToken);
    }
  }

  async function logout() {
    if (loggingOut.current) return;

    loggingOut.current = true;

    try {
      if (refreshPromise.current) {
        await refreshPromise.current.catch(() => {});
      }

      const currentSession = sessionRef.current;

      if (currentSession) {
        try {
          await authApi.logout(
            currentSession.accessToken
          );
        } catch (error) {
          if (
            !(error instanceof ApiError) ||
            error.status !== 401
          ) {
            throw error;
          }

          try {
            const renewed = await authApi.refresh(
              currentSession.refreshToken
            );

            await saveSession(renewed);
            await authApi.logout(renewed.accessToken);
          } catch (refreshError) {
            if (
              !(refreshError instanceof ApiError) ||
              refreshError.status !== 401
            ) {
              throw refreshError;
            }
          }
        }
      }

      await clearSession();
    } finally {
      loggingOut.current = false;
    }
  }

  return (
    <AuthContext.Provider
      value={{
        user: session?.user ?? null,
        accessToken: session?.accessToken ?? null,
        isInitializing,
        initializationError,
        login,
        register,
        logout,
        restoreSession,
        refreshSession,
        authenticatedRequest,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error(
      "useAuth must be used inside AuthProvider"
    );
  }

  return context;
}
