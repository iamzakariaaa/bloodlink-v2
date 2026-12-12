import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import { useAuth } from "../context/AuthContext";

import {
  createMessagingSocket,
} from "../services/socket.service";

import type {
  MessagingSocket,
} from "../services/socket.service";

import type {
  SocketConnectionStatus,
} from "../types/conversation.types";

export function useMessagingSocket(
  enabled = true
) {
  const {
    user,
    accessToken,
    refreshSession,
  } = useAuth();

  const userId = user?.id;

  const [socket, setSocket] =
    useState<MessagingSocket | null>(null);

  const [status, setStatus] =
    useState<SocketConnectionStatus>(
      "disconnected"
    );

  const [error, setError] =
    useState<string | null>(null);

  const [connectionVersion, setConnectionVersion] =
    useState(0);

  const refreshRef = useRef(refreshSession);

  refreshRef.current = refreshSession;

  const attemptedRefresh = useRef(false);

  useEffect(() => {
    attemptedRefresh.current = false;
  }, [userId, enabled]);

  useEffect(() => {
    if (!enabled || !userId || !accessToken) {
      setSocket(null);
      setStatus("disconnected");
      setError(null);

      return;
    }

    let disposed = false;
    let recovering = false;

    let client: MessagingSocket;

    try {
      client = createMessagingSocket(accessToken);
    } catch {
      setSocket(null);
      setStatus("error");
      setError("Unable to initialize messaging");

      return;
    }

    setSocket(client);
    setStatus("connecting");
    setError(null);

    async function recoverAuthentication() {
      if (disposed || recovering) {
        return;
      }

      if (attemptedRefresh.current) {
        setStatus("error");
        setError("Messaging authentication failed");
        return;
      }

      attemptedRefresh.current = true;
      recovering = true;

      setStatus("reconnecting");

      try {
        await refreshRef.current();

        // AuthContext updates the access token.
        // The effect then creates a new connection.

      } catch {
        if (!disposed) {
          setStatus("error");
          setError(
            "Unable to restore messaging session"
          );
        }
      } finally {
        recovering = false;
      }
    }

    client.on("connect", () => {
      if (disposed) return;

      attemptedRefresh.current = false;

      setStatus("connected");
      setError(null);

      console.log("Messaging connected:", client.id);
    });

    client.on("disconnect", (reason) => {
      if (disposed) return;

      if (reason === "io server disconnect") {
        void recoverAuthentication();
        return;
      }

      setStatus(
        client.active
          ? "reconnecting"
          : "disconnected"
      );
    });

    client.on("connect_error", (connectionError) => {
      if (disposed) return;

      if (
        connectionError.message === "Unauthorized"
      ) {
        void recoverAuthentication();
        return;
      }

      setStatus(
        client.active
          ? "reconnecting"
          : "error"
      );

      setError("Unable to connect to messaging");
    });

    client.on("auth:expired", () => {
      if (disposed) return;

      void recoverAuthentication();
    });

    client.connect();

    return () => {
      disposed = true;

      client.removeAllListeners();
      client.disconnect();
    };

  }, [
    enabled,
    userId,
    accessToken,
    connectionVersion,
  ]);

  const reconnect = useCallback(() => {
    attemptedRefresh.current = false;

    setConnectionVersion(
      (previous) => previous + 1
    );
  }, []);

  return {
    socket,
    status,
    error,
    reconnect,
    isConnected: status === "connected",
  };
}