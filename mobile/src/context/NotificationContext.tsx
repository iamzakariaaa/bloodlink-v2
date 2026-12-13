import {
  createContext,
  useContext,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import type {
  ReactNode,
} from "react";

import {
  useAuth,
} from "./AuthContext";

import {
  useMessaging,
} from "./MessagingContext";

import {
  notificationApi,
} from "../api/notification.api";

import type {
  NotificationUnreadCount,
} from "../types/notification.types";

interface NotificationContextValue {
  unreadCount: number;

  revision: number;

  refreshUnreadCount: () => Promise<void>;

  invalidateNotifications: () => void;
}

const NotificationContext =
  createContext<NotificationContextValue | undefined>(
    undefined
  );

interface Props {
  children: ReactNode;
}

export function NotificationProvider({
  children,
}: Props) {
  const {
    user,
    authenticatedRequest,
  } = useAuth();

  // REUSE EXISTING SOCKET CONNECTION
  const {
    socket,
    isConnected,
    isForeground,
  } = useMessaging();

  const userId = user?.id;

  const [unreadCount, setUnreadCount] =
    useState(0);

  const [revision, setRevision] =
    useState(0);

  const requestRef =
    useRef(authenticatedRequest);

  requestRef.current = authenticatedRequest;

  // PREVENT OUTDATED REQUESTS FROM UPDATING STATE
  const requestVersion = useRef(0);

  // RETRIEVE AUTHORITATIVE UNREAD COUNT
  const refreshUnreadCount = useCallback(
    async (): Promise<void> => {
      const version =
        ++requestVersion.current;

      if (!userId) {
        setUnreadCount(0);
        return;
      }

      try {
        const result: NotificationUnreadCount =
          await requestRef.current<NotificationUnreadCount>(
            (token) =>
              notificationApi.getUnreadCount(token)
          );

        if (
          version === requestVersion.current
        ) {
          setUnreadCount(
            result.unreadCount
          );
        }

      } catch (error) {
        console.warn(
          "Unable to refresh notification count:",
          error
        );
      }
    },
    [userId]
  );

  // NOTIFY INTERESTED SCREENS THAT DATA CHANGED
  const invalidateNotifications = useCallback(
    (): void => {
      setRevision(
        (previous) => previous + 1
      );

      void refreshUnreadCount();
    },
    [refreshUnreadCount]
  );

  // RESET WHEN AUTHENTICATED USER CHANGES
  useEffect(() => {
    setUnreadCount(0);
    setRevision(0);

    return () => {
      requestVersion.current++;
    };
  }, [userId]);

  // SYNCHRONIZE WHEN APPLICATION RETURNS
  // TO FOREGROUND OR SOCKET RECONNECTS
  useEffect(() => {
    if (!userId || !isForeground) {
      return;
    }

    invalidateNotifications();

  }, [
    userId,
    isForeground,
    isConnected,
    invalidateNotifications,
  ]);

  // REAL-TIME NOTIFICATION INVALIDATION
  useEffect(() => {
    if (
      !socket ||
      !userId ||
      !isForeground
    ) {
      return;
    }

    let timer: ReturnType<typeof setTimeout>
      | null = null;

    function handleNotificationEvent() {
      // GROUP EVENTS INTO A SHORT WINDOW
      if (timer !== null) {
        return;
      }

      timer = setTimeout(() => {
        timer = null;

        invalidateNotifications();
      }, 300);
    }

    socket.on(
      "notification:new",
      handleNotificationEvent
    );

    socket.on(
      "notification:updated",
      handleNotificationEvent
    );

    return () => {
      if (timer !== null) {
        clearTimeout(timer);
      }

      socket.off(
        "notification:new",
        handleNotificationEvent
      );

      socket.off(
        "notification:updated",
        handleNotificationEvent
      );
    };
  }, [
    socket,
    userId,
    isForeground,
    invalidateNotifications,
  ]);

  // FALLBACK SYNCHRONIZATION
  useEffect(() => {
    if (!userId || !isForeground) {
      return;
    }

    const timer = setInterval(() => {
      invalidateNotifications();
    }, 30_000);

    return () => {
      clearInterval(timer);
    };
  }, [
    userId,
    isForeground,
    invalidateNotifications,
  ]);

  return (
    <NotificationContext.Provider
      value={{
        unreadCount,
        revision,
        refreshUnreadCount,
        invalidateNotifications,
      }}
    >
      {children}
    </NotificationContext.Provider>
  );
}

export function useNotifications():
  NotificationContextValue {
  const context =
    useContext(NotificationContext);

  if (!context) {
    throw new Error(
      "useNotifications must be used inside NotificationProvider"
    );
  }

  return context;
}