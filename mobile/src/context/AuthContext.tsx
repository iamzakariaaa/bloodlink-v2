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

const AuthContext =
  createContext<AuthContextValue | null>(null);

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

  const sessionRef =
    useRef<AuthSession | null>(null);

  const refreshPromise =
    useRef<Promise<string> | null>(null);

  const restorePromise =
    useRef<Promise<void> | null>(null);

  const loggingOut = useRef(false);

  const authenticating = useRef(false);

  // IDENTIFIES THE CURRENT AUTHENTICATION LIFECYCLE
  const sessionGeneration = useRef(0);

  function assertCurrentSession(
    generation: number
  ): void {
    if (
      generation !== sessionGeneration.current ||
      loggingOut.current
    ) {
      throw new ApiError(
        401,
        "Authentication session has changed"
      );
    }
  }

  async function saveSession(
    newSession: AuthSession
  ) {
    await tokenStorage.save(
      newSession.refreshToken
    );

    sessionRef.current = newSession;
    setSession(newSession);
  }

  async function clearSession() {
    sessionGeneration.current++;

    sessionRef.current = null;
    setSession(null);

    await tokenStorage.clear();
  }

  // REFRESH ACCESS TOKEN
  function refreshSession(): Promise<string> {
    if (loggingOut.current || authenticating.current) {
      return Promise.reject(
        new ApiError(
          401,
          "Authentication is changing"
        )
      );
    }

    if (refreshPromise.current) {
      return refreshPromise.current;
    }

    const generation =
      sessionGeneration.current;

    const promise = (async () => {
      const refreshToken =
        sessionRef.current?.refreshToken ??
        (await tokenStorage.get());

      if (!refreshToken) {
        throw new ApiError(
          401,
          "No active session"
        );
      }

      try {
        const result =
          await authApi.refresh(refreshToken);

        if (
          generation !== sessionGeneration.current
        ) {
          throw new ApiError(
            401,
            "Authentication session has changed"
          );
        }

        await saveSession(result);

        return result.accessToken;

      } catch (error) {
        if (
          generation === sessionGeneration.current &&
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

  // RESTORE SESSION FROM SECURE STORAGE
  function restoreSession(): Promise<void> {
    if (restorePromise.current) {
      return restorePromise.current;
    }

    setIsInitializing(true);
    setInitializationError(null);

    const promise = (async () => {
      try {
        const refreshToken =
          await tokenStorage.get();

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

  // SHARED LOGIN AND REGISTRATION LOGIC
  async function authenticate(
    operation: () => Promise<AuthSession>
  ): Promise<void> {
    if (
      loggingOut.current ||
      authenticating.current ||
      restorePromise.current ||
      sessionRef.current
    ) {
      throw new ApiError(
        409,
        "Another authentication operation is active"
      );
    }

    authenticating.current = true;

    sessionGeneration.current++;

    try {
      if (refreshPromise.current) {
        await refreshPromise.current.catch(
          () => {}
        );
      }

      const result = await operation();

      await saveSession(result);

    } finally {
      authenticating.current = false;
    }
  }

  async function login(input: LoginInput) {
    await authenticate(
      () => authApi.login(input)
    );
  }

  async function register(input: RegisterInput) {
    await authenticate(
      () => authApi.register(input)
    );
  }

  // EXECUTE AUTHENTICATED API REQUEST
  async function authenticatedRequest<T>(
    request: (token: string) => Promise<T>
  ): Promise<T> {
    if (
      loggingOut.current ||
      authenticating.current
    ) {
      throw new ApiError(
        401,
        "Authentication is changing"
      );
    }

    const generation =
      sessionGeneration.current;

    const token =
      sessionRef.current?.accessToken ??
      (await refreshSession());

    assertCurrentSession(generation);

    try {
      const result = await request(token);

      assertCurrentSession(generation);

      return result;

    } catch (error) {
      // NEVER RETRY AN OLD REQUEST UNDER
      // ANOTHER AUTHENTICATION SESSION
      assertCurrentSession(generation);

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

      assertCurrentSession(generation);

      const result = await request(newToken);

      assertCurrentSession(generation);

      return result;
    }
  }

  // LOGOUT
  async function logout(): Promise<void> {
    if (loggingOut.current) {
      return;
    }

    if (authenticating.current) {
      throw new ApiError(
        409,
        "Authentication is in progress"
      );
    }

    loggingOut.current = true;

    try {
      // ALLOW ACTIVE REFRESH TO FINISH
      if (refreshPromise.current) {
        await refreshPromise.current.catch(
          () => {}
        );
      }

      const currentSession =
        sessionRef.current;

      if (currentSession) {
        try {
          await authApi.logout(
            currentSession.accessToken
          );

        } catch (error) {
          if (
            error instanceof ApiError &&
            error.status === 401
          ) {
            const renewed =
              await authApi.refresh(
                currentSession.refreshToken
              );

            await authApi.logout(
              renewed.accessToken
            );

          } else {
            throw error;
          }
        }
      }

    } catch {
      // SERVER REVOCATION COULD NOT BE CONFIRMED.
      // LOCAL CREDENTIALS MUST STILL BE REMOVED.
      console.warn(
        "Unable to confirm remote session revocation"
      );

    } finally {
      try {
        await clearSession();
      } finally {
        loggingOut.current = false;
      }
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