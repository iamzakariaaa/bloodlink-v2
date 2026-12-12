import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";

import type { ReactNode } from "react";

import { AppState } from "react-native";

import { useAuth } from "./AuthContext";

import {
  useMessagingSocket,
} from "../hooks/useMessagingSocket";

import {
  conversationApi,
} from "../api/conversation.api";

type MessagingContextValue =
  ReturnType<typeof useMessagingSocket> & {
    unreadCount: number;
    refreshUnreadCount: () => Promise<void>;
    isForeground: boolean;
  };

const MessagingContext =
  createContext<MessagingContextValue | null>(null);

export function MessagingProvider({
  children,
}: {
  children: ReactNode;
}) {
  const {
    user,
    authenticatedRequest,
  } = useAuth();

  const userId = user?.id;

  const [isForeground, setIsForeground] =
    useState(AppState.currentState === "active");

  const connection = useMessagingSocket(
    Boolean(userId) && isForeground
  );

  const { socket, isConnected } = connection;

  const [unreadCount, setUnreadCount] =
    useState(0);

  const requestRef = useRef(authenticatedRequest);
  requestRef.current = authenticatedRequest;

  const requestVersion = useRef(0);

  // TRACK WHETHER THE APP IS IN THE FOREGROUND
  useEffect(() => {
    const subscription = AppState.addEventListener(
      "change",
      (state) => {
        setIsForeground(state === "active");
      }
    );

    return () => {
      subscription.remove();
    };
  }, []);

  // FETCH THE AUTHORITATIVE DATABASE COUNT
  const refreshUnreadCount = useCallback(
    async () => {
      const version = ++requestVersion.current;

      if (!userId) {
        setUnreadCount(0);
        return;
      }

      try {
        const result = await requestRef.current(
          (token) =>
            conversationApi.getUnreadCount(token)
        );

        if (version === requestVersion.current) {
          setUnreadCount(result.unreadCount);
        }

      } catch (error) {
        if (version === requestVersion.current) {
          console.warn(
            "Unable to refresh unread count:",
            error
          );
        }
      }
    },
    [userId]
  );

  // RESET COUNTS WHEN THE ACCOUNT CHANGES
  useEffect(() => {
    setUnreadCount(0);

    void refreshUnreadCount();

    return () => {
      requestVersion.current++;
    };
  }, [refreshUnreadCount]);

  // DEBOUNCE PERSONAL UNREAD NOTIFICATIONS
  useEffect(() => {
    if (!socket || !isForeground) {
      return;
    }

    let timer: ReturnType<typeof setTimeout>
      | null = null;

    function handleUnreadUpdated() {
      if (timer !== null) {
        clearTimeout(timer);
      }

      timer = setTimeout(() => {
        timer = null;

        void refreshUnreadCount();
      }, 300);
    }

    socket.on(
      "unread:updated",
      handleUnreadUpdated
    );

    return () => {
      if (timer !== null) {
        clearTimeout(timer);
      }

      socket.off(
        "unread:updated",
        handleUnreadUpdated
      );
    };
  }, [
    socket,
    refreshUnreadCount,
    isForeground,
  ]);

  // SYNCHRONIZE AFTER RECONNECTION
  useEffect(() => {
    if (isConnected) {
      void refreshUnreadCount();
    }
  }, [isConnected, refreshUnreadCount]);

  // RECOVER FROM MISSED NOTIFICATIONS
  useEffect(() => {
    if (!userId || !isForeground) return;

    void refreshUnreadCount();

    const timer = setInterval(() => {
      void refreshUnreadCount();
    }, 20000);

    return () => {
      clearInterval(timer);
      requestVersion.current++;
    };
  }, [
    userId,
    isForeground,
    refreshUnreadCount,
  ]);

  return (
    <MessagingContext.Provider
      value={{
        ...connection,
        unreadCount,
        refreshUnreadCount,
        isForeground,
      }}
    >
      {children}
    </MessagingContext.Provider>
  );
}

export function useMessaging() {
  const context = useContext(MessagingContext);

  if (!context) {
    throw new Error(
      "useMessaging must be used inside MessagingProvider"
    );
  }

  return context;
}