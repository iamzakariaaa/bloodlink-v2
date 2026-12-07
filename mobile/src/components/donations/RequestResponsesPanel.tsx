import {
  useEffect,
  useState,
  useRef,
  useCallback,
} from "react";

import {
  View,
  Text,
  ActivityIndicator,
  Alert,
  StyleSheet,
} from "react-native";

import { useAuth } from "../../context/AuthContext";

import {
  donationResponseApi,
} from "../../api/donationResponse.api";

import DonationResponseCard from "./DonationResponseCard";
import  Button  from "../ui/Button";
import { EmptyState } from "../ui/EmptyState";

import type {
  DonationResponse,
  DonationStatusUpdate,
} from "../../types/donationResponse.types";

import type {
  BloodRequest,
} from "../../types/bloodRequest.types";

import {
  colors,
  spacing,
} from "../../theme";

interface Props {
  request: BloodRequest;
}

export default function RequestResponsesPanel({
  request,
}: Props) {
  const { authenticatedRequest } = useAuth();

  const [responses, setResponses] =
    useState<DonationResponse[]>([]);

  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);

  const [updatingId, setUpdatingId] =
    useState<string | null>(null);

  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [error, setError] = useState("");

  const requestRef = useRef(authenticatedRequest);
  requestRef.current = authenticatedRequest;

  const requestVersion = useRef(0);
  const updateLock = useRef(false);
  const paginationLock = useRef(false);

  const loadResponses = useCallback(
    async (targetPage = 1) => {
      if (
        targetPage > 1 &&
        paginationLock.current
      ) {
        return;
      }

      paginationLock.current = true;

      const version = ++requestVersion.current;

      if (targetPage === 1) {
        setLoading(true);
        setLoadingMore(false);
      } else {
        setLoadingMore(true);
      }

      setError("");

      try {
        const result = await requestRef.current(
          (token) =>
            donationResponseApi.listByRequest(
              request.id,
              targetPage,
              token
            )
        );

        if (
          version !== requestVersion.current
        ) {
          return;
        }

        setResponses((previous) => {
          if (targetPage === 1) {
            return result.responses;
          }

          return Array.from(
            new Map(
              [
                ...previous,
                ...result.responses,
              ].map((item) => [item.id, item])
            ).values()
          );
        });

        setPage(result.pagination.page);
        setTotal(result.pagination.total);
        setTotalPages(
          result.pagination.totalPages
        );
      } catch (err) {
        if (
          version === requestVersion.current
        ) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load responses"
          );
        }
      } finally {
        if (
          version === requestVersion.current
        ) {
          setLoading(false);
          setLoadingMore(false);
          paginationLock.current = false;
        }
      }
    },
    [request.id]
  );

  useEffect(() => {
    void loadResponses();

    return () => {
      requestVersion.current += 1;
      paginationLock.current = false;
    };
  }, [loadResponses, request.status]);

  const updateStatus = async (
    responseId: string,
    status: DonationStatusUpdate
  ) => {
    if (
      updateLock.current ||
      status === "WITHDRAWN"
    ) {
      return;
    }

    updateLock.current = true;
    setUpdatingId(responseId);

    try {
      const result = await authenticatedRequest(
        (token) =>
          donationResponseApi.updateStatus(
            responseId,
            status,
            token
          )
      );

      setResponses((previous) =>
        previous.map((item) =>
          item.id === responseId
            ? result
            : item
        )
      );
    } catch (err) {
      Alert.alert(
        "Unable to update response",
        err instanceof Error
          ? err.message
          : "Please try again."
      );

      await loadResponses(1);
    } finally {
      updateLock.current = false;
      setUpdatingId(null);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>
        Donor responses ({total})
      </Text>

      <Button
        title="Refresh responses"
        variant="outline"
        disabled={
          loading ||
          loadingMore ||
          updatingId !== null
        }
        onPress={() => void loadResponses(1)}
      />

      {loading ? (
        <ActivityIndicator
          color={colors.primary}
        />
      ) : (
        <>
          {error ? (
            <View style={styles.errorContainer}>
              <Text style={styles.errorText}>
                {error}
              </Text>

              <Button
                title="Try again"
                variant="outline"
                onPress={() =>
                  void loadResponses(1)
                }
              />
            </View>
          ) : null}

          {!error && responses.length === 0 && (
            <EmptyState
              icon="people-outline"
              title="No responses yet"
              description="Donation offers will appear here when donors respond to your request."
            />
          )}

          {responses.map((response) => (
            <DonationResponseCard
              key={response.id}
              response={{
                ...response,
                request: {
                  ...response.request,
                  status: request.status,
                  neededBy: request.neededBy,
                },
              }}
              mode="incoming"
              updating={
                updatingId !== null ||
                loadingMore
              }
              onStatusChange={updateStatus}
            />
          ))}

          {loadingMore ? (
            <ActivityIndicator
              color={colors.primary}
            />
          ) : page < totalPages ? (
            <Button
              title="Load more responses"
              variant="outline"
              disabled={updatingId !== null}
              onPress={() =>
                void loadResponses(page + 1)
              }
            />
          ) : null}
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.md,
  },

  title: {
    color: colors.text,
    fontSize: 18,
    fontWeight: "700",
  },

  errorContainer: {
    gap: spacing.sm,
  },

  errorText: {
    color: colors.error,
    fontSize: 13,
  },
});
