
import {
  useEffect,
  useState,
  useCallback,
  useRef,
} from "react";

import {
  View,
  Text,
  FlatList,
  Pressable,
  ActivityIndicator,
  Alert,
  StyleSheet,
} from "react-native";

import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";

import { useAuth } from "../../context/AuthContext";

import {
  donationResponseApi,
} from "../../api/donationResponse.api";

import DonationResponseCard from "../../components/donations/DonationResponseCard";

import  Button  from "../../components/ui/Button";
import { EmptyState } from "../../components/ui/EmptyState";

import type {
  DonationResponse,
  DonationStatusUpdate,
} from "../../types/donationResponse.types";

import {
  colors,
  spacing,
  radius,
} from "../../theme";

interface Props {
  onClose: () => void;
}

export default function MyDonationsScreen({
  onClose,
}: Props) {
  const { authenticatedRequest } = useAuth();

  const [responses, setResponses] =
    useState<DonationResponse[]>([]);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);

  const [updatingId, setUpdatingId] =
    useState<string | null>(null);

  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [error, setError] = useState("");

  const requestRef = useRef(authenticatedRequest);
  requestRef.current = authenticatedRequest;

  const requestVersion = useRef(0);
  const updateLock = useRef(false);
  const paginationLock = useRef(false);

  const loadResponses = useCallback(
    async (
      targetPage = 1,
      refresh = false
    ) => {
      if (
        targetPage > 1 &&
        paginationLock.current
      ) {
        return;
      }

      paginationLock.current = true;

      const version = ++requestVersion.current;

      if (refresh) {
        setRefreshing(true);
        setLoadingMore(false);
      } else if (targetPage > 1) {
        setLoadingMore(true);
      } else {
        setLoading(true);
      }

      setError("");

      try {
        const result = await requestRef.current(
          (token) =>
            donationResponseApi.listMine(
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
              : "Unable to load your donations"
          );
        }
      } finally {
        if (
          version === requestVersion.current
        ) {
          setLoading(false);
          setRefreshing(false);
          setLoadingMore(false);
          paginationLock.current = false;
        }
      }
    },
    []
  );

  useEffect(() => {
    void loadResponses();

    return () => {
      requestVersion.current += 1;
      paginationLock.current = false;
    };
  }, [loadResponses]);

  const updateStatus = async (
    responseId: string,
    status: DonationStatusUpdate
  ) => {
    if (
      status !== "WITHDRAWN" ||
      updateLock.current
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
        "Unable to withdraw response",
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
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Pressable
          style={styles.backButton}
          onPress={onClose}
          accessibilityLabel="Go back"
        >
          <Ionicons
            name="arrow-back"
            size={24}
            color={colors.primary}
          />
        </Pressable>

        <Text style={styles.title}>
          My donations
        </Text>
      </View>

      <FlatList
        data={loading ? [] : responses}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshing={refreshing}
        onRefresh={() => {
          if (!updateLock.current) {
            void loadResponses(1, true);
          }
        }}
        ListHeaderComponent={
          <View style={styles.headerContent}>
            <View style={styles.banner}>
              <Ionicons
                name="heart-outline"
                size={32}
                color={colors.primary}
              />

              <Text style={styles.bannerTitle}>
                Your donation offers
              </Text>

              <Text style={styles.subtitle}>
                Track your responses and their
                current status.
              </Text>
            </View>

            {error ? (
              <View style={styles.errorContainer}>
                <Text style={styles.errorText}>
                  {error}
                </Text>

                <Button
                  title="Try again"
                  variant="outline"
                  onPress={() =>
                    void loadResponses()
                  }
                />
              </View>
            ) : null}
          </View>
        }
        renderItem={({ item }) => (
          <DonationResponseCard
            response={item}
            mode="outgoing"
            updating={
              updatingId !== null ||
              refreshing ||
              loadingMore
            }
            onStatusChange={updateStatus}
          />
        )}
        ListEmptyComponent={
          loading ? (
            <ActivityIndicator
              color={colors.primary}
              size="large"
            />
          ) : error ? undefined : (
            <EmptyState
              icon="heart-outline"
              title="No donation offers yet"
              description="Respond to a blood request to start helping people in need."
            />
          )
        }
        ListFooterComponent={
          loadingMore ? (
            <ActivityIndicator
              color={colors.primary}
            />
          ) : !loading &&
            !refreshing &&
            page < totalPages ? (
            <Button
              title="Load more"
              variant="outline"
              disabled={updatingId !== null}
              onPress={() =>
                void loadResponses(page + 1)
              }
            />
          ) : undefined
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },

  header: {
    flexDirection: "row",
    alignItems: "center",
    padding: spacing.lg,
    gap: spacing.md,
  },

  backButton: {
    width: 44,
    height: 44,
    borderRadius: radius.md,
    backgroundColor: colors.primaryLight,
    justifyContent: "center",
    alignItems: "center",
  },

  title: {
    fontSize: 24,
    color: colors.text,
    fontWeight: "700",
  },

  content: {
    padding: spacing.lg,
    gap: spacing.md,
    paddingBottom: spacing.xl,
  },

  headerContent: {
    gap: spacing.md,
  },

  banner: {
    backgroundColor: colors.primaryLight,
    borderRadius: radius.lg,
    padding: spacing.lg,
    gap: spacing.sm,
  },

  bannerTitle: {
    color: colors.primary,
    fontWeight: "700",
    fontSize: 20,
  },

  subtitle: {
    color: colors.textSecondary,
    fontSize: 14,
    lineHeight: 21,
  },

  errorContainer: {
    gap: spacing.sm,
  },

  errorText: {
    color: colors.error,
    fontSize: 13,
  },
});
