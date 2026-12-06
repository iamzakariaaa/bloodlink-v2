import {
  useState,
  useCallback,
  useRef,
} from "react";

import {
  View,
  Text,
  TextInput,
  Pressable,
  ScrollView,
  FlatList,
  ActivityIndicator,
  Modal,
  Keyboard,
} from "react-native";

import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "@react-navigation/native";

import { useAuth } from "../../context/AuthContext";
import { bloodRequestApi } from "../../api/bloodRequest.api";

import { BLOOD_GROUPS } from "../../constants/bloodGroups";
import { URGENCY_OPTIONS } from "../../constants/request.constants";

import BloodRequestCard from "../../components/requests/BloodRequestCard";
import  Button  from "../../components/ui/Button";
import { EmptyState } from "../../components/ui/EmptyState";

import RequestFormScreen from "./RequestFormScreen";
import RequestDetailsScreen from "./RequestDetailsScreen";

import type {
  BloodRequest,
  RequestFilters,
  RequestUrgency,
} from "../../types/bloodRequest.types";

import type {
  BloodGroup,
} from "../../types/profile.types";

import { colors } from "../../theme";
import { styles } from "./request.styles";

type FeedMode = "all" | "mine";

type ActiveModal =
  | { type: "create" }
  | { type: "details"; id: string }
  | { type: "edit"; request: BloodRequest }
  | null;

export default function RequestsScreen() {
  const { authenticatedRequest } = useAuth();

  const [mode, setMode] = useState<FeedMode>("all");

  const [requests, setRequests] =
    useState<BloodRequest[]>([]);

  const [cityInput, setCityInput] = useState("");
  const [city, setCity] = useState("");

  const [bloodGroup, setBloodGroup] =
    useState<BloodGroup | undefined>();

  const [urgency, setUrgency] =
    useState<RequestUrgency | undefined>();

  const [showFilters, setShowFilters] = useState(false);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);

  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [error, setError] = useState("");

  const [modal, setModal] = useState<ActiveModal>(null);

  const requestRef = useRef(authenticatedRequest);
  requestRef.current = authenticatedRequest;

  const requestId = useRef(0);
  const paginationLock = useRef(false);

  const loadRequests = useCallback(
    async (
      targetPage = 1,
      refresh = false
    ) => {
      if (targetPage > 1 && paginationLock.current) {
        return;
      }

      if (targetPage > 1) {
        paginationLock.current = true;
      } else {
        paginationLock.current = false;
        setLoadingMore(false);
      }

      const id = ++requestId.current;

      if (refresh) {
        setRefreshing(true);
      } else if (targetPage > 1) {
        setLoadingMore(true);
      } else {
        setLoading(true);
      }

      setError("");

      try {
        const filters: RequestFilters = {
          page: targetPage,
          limit: 20,
          city: city || undefined,
          bloodGroup,
          urgency,
        };

        const result = await requestRef.current(
          (token) =>
            mode === "mine"
              ? bloodRequestApi.listMine(filters, token)
              : bloodRequestApi.list(filters, token)
        );

        if (id !== requestId.current) return;

        setRequests((previous) => {
          if (targetPage === 1) {
            return result.requests;
          }

          const combined = [
            ...previous,
            ...result.requests,
          ];

          return Array.from(
            new Map(
              combined.map((item) => [item.id, item])
            ).values()
          );
        });

        setPage(result.pagination.page);
        setTotalPages(result.pagination.totalPages);
      } catch (error) {
        if (id === requestId.current) {
          setError(
            error instanceof Error
              ? error.message
              : "Unable to load blood requests"
          );
        }
      } finally {
        if (id === requestId.current) {
          setLoading(false);
          setRefreshing(false);
          setLoadingMore(false);
          paginationLock.current = false;
        }
      }
    },
    [mode, city, bloodGroup, urgency]
  );

  useFocusEffect(
    useCallback(() => {
      void loadRequests();

      return () => {
        requestId.current += 1;
        paginationLock.current = false;
      };
    }, [loadRequests])
  );

  const resetFilters = () => {
    setCity("");
    setCityInput("");
    setBloodGroup(undefined);
    setUrgency(undefined);
    Keyboard.dismiss();
  };

  const closeModal = () => {
    setModal(null);
  };

  const handleSuccess = (request: BloodRequest) => {
    setModal({
      type: "details",
      id: request.id,
    });

    void loadRequests(1);
  };

  return (
    <SafeAreaView
      style={styles.container}
      edges={["top", "left", "right"]}
    >
      <View style={styles.header}>
        <Text style={[styles.title, { flex: 1 }]}>
          Blood requests
        </Text>

        <Pressable
          accessibilityLabel="Create blood request"
          style={[
            styles.iconButton,
            styles.primaryIconButton,
          ]}
          onPress={() => setModal({ type: "create" })}
        >
          <Ionicons
            name="add"
            size={28}
            color={colors.white}
          />
        </Pressable>
      </View>

      <FlatList
        data={loading ? [] : requests}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        refreshing={refreshing}
        onRefresh={() => void loadRequests(1, true)}
        ListHeaderComponent={
          <View style={{ gap: 16 }}>
            <View style={styles.tabs}>
              {(
                [
                  ["all", "All requests"],
                  ["mine", "My requests"],
                ] as const
              ).map(([value, label]) => (
                <Pressable
                  key={value}
                  onPress={() => setMode(value)}
                  style={[
                    styles.tab,
                    mode === value && styles.activeTab,
                  ]}
                >
                  <Text
                    style={[
                      styles.tabText,
                      mode === value &&
                        styles.activeTabText,
                    ]}
                  >
                    {label}
                  </Text>
                </Pressable>
              ))}
            </View>

            <View style={styles.row}>
              <TextInput
                style={[styles.input, { flex: 1 }]}
                placeholder="Filter by city"
                placeholderTextColor={colors.textMuted}
                value={cityInput}
                onChangeText={setCityInput}
                returnKeyType="search"
                onSubmitEditing={() => {
                  setCity(cityInput.trim());
                  Keyboard.dismiss();
                }}
              />

              <Pressable
                style={styles.iconButton}
                onPress={() => {
                  setCity(cityInput.trim());
                  Keyboard.dismiss();
                }}
              >
                <Ionicons
                  name="search"
                  size={23}
                  color={colors.primary}
                />
              </Pressable>

              <Pressable
                style={styles.iconButton}
                onPress={() =>
                  setShowFilters((value) => !value)
                }
              >
                <Ionicons
                  name="options-outline"
                  size={24}
                  color={colors.primary}
                />
              </Pressable>
            </View>

            {showFilters && (
              <View style={styles.card}>
                <View style={styles.rowBetween}>
                  <Text style={styles.label}>
                    Blood group
                  </Text>

                  <Pressable onPress={resetFilters}>
                    <Text style={styles.link}>
                      Reset
                    </Text>
                  </Pressable>
                </View>

                <ScrollView
                  horizontal
                  keyboardShouldPersistTaps="handled"
                  showsHorizontalScrollIndicator={false}
                >
                  <View style={styles.row}>
                    <Pressable
                      style={[
                        styles.option,
                        !bloodGroup &&
                          styles.optionSelected,
                      ]}
                      onPress={() =>
                        setBloodGroup(undefined)
                      }
                    >
                      <Text
                        style={[
                          styles.optionText,
                          !bloodGroup &&
                            styles.optionTextSelected,
                        ]}
                      >
                        All
                      </Text>
                    </Pressable>

                    {BLOOD_GROUPS.map((group) => (
                      <Pressable
                        key={group.value}
                        onPress={() =>
                          setBloodGroup(group.value)
                        }
                        style={[
                          styles.option,
                          bloodGroup === group.value &&
                            styles.optionSelected,
                        ]}
                      >
                        <Text
                          style={[
                            styles.optionText,
                            bloodGroup === group.value &&
                              styles.optionTextSelected,
                          ]}
                        >
                          {group.label}
                        </Text>
                      </Pressable>
                    ))}
                  </View>
                </ScrollView>

                <Text style={styles.label}>
                  Urgency
                </Text>

                <View style={styles.options}>
                  <Pressable
                    onPress={() => setUrgency(undefined)}
                    style={[
                      styles.option,
                      !urgency && styles.optionSelected,
                    ]}
                  >
                    <Text
                      style={[
                        styles.optionText,
                        !urgency &&
                          styles.optionTextSelected,
                      ]}
                    >
                      All
                    </Text>
                  </Pressable>

                  {URGENCY_OPTIONS.map((item) => (
                    <Pressable
                      key={item.value}
                      onPress={() =>
                        setUrgency(item.value)
                      }
                      style={[
                        styles.option,
                        urgency === item.value &&
                          styles.optionSelected,
                      ]}
                    >
                      <Text
                        style={[
                          styles.optionText,
                          urgency === item.value &&
                            styles.optionTextSelected,
                        ]}
                      >
                        {item.label}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              </View>
            )}

            {error ? (
              <View style={styles.card}>
                <Text style={styles.errorText}>
                  {error}
                </Text>

                <Button
                  title="Try again"
                  onPress={() => void loadRequests(1)}
                />
              </View>
            ) : null}
          </View>
        }
        renderItem={({ item }) => (
          <BloodRequestCard
            request={item}
            onPress={() =>
              setModal({
                type: "details",
                id: item.id,
              })
            }
          />
        )}
        ListEmptyComponent={
          loading ? (
            <View style={{ padding: 40 }}>
              <ActivityIndicator
                size="large"
                color={colors.primary}
              />
            </View>
          ) : error ? undefined : (
            <EmptyState
              icon="water-outline"
              title="No blood requests"
              description={
                mode === "mine"
                  ? "Your blood requests will appear here."
                  : "No open requests match your filters."
              }
            />
          )
        }
        ListFooterComponent={
          loadingMore ? (
            <ActivityIndicator color={colors.primary} />
          ) : !loading &&
            !refreshing &&
            page < totalPages ? (
            <Button
              title="Load more"
              variant="outline"
              onPress={() =>
                void loadRequests(page + 1)
              }
            />
          ) : undefined
        }
      />

      <Modal
        visible={modal !== null}
        animationType="slide"
        presentationStyle="fullScreen"
        onRequestClose={closeModal}
      >
        {modal?.type === "create" && (
          <RequestFormScreen
            onClose={closeModal}
            onSuccess={handleSuccess}
          />
        )}

        {modal?.type === "edit" && (
          <RequestFormScreen
            request={modal.request}
            onClose={() =>
              setModal({
                type: "details",
                id: modal.request.id,
              })
            }
            onSuccess={handleSuccess}
          />
        )}

        {modal?.type === "details" && (
          <RequestDetailsScreen
            key={modal.id}
            requestId={modal.id}
            onClose={closeModal}
            onEdit={(request) =>
              setModal({
                type: "edit",
                request,
              })
            }
            onChanged={() => void loadRequests(1)}
          />
        )}
      </Modal>
    </SafeAreaView>
  );
}
