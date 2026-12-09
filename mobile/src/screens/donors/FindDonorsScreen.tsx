import {
  useState,
  useEffect,
  useRef,
} from "react";

import {
  View,
  Text,
  TextInput,
  Pressable,
  FlatList,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Keyboard,
  Modal,
} from "react-native";

import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";

import { useAuth } from "../../context/AuthContext";
import { donorApi } from "../../api/donor.api";
import { profileApi } from "../../api/profile.api";

import { BLOOD_GROUPS } from "../../constants/bloodGroups";

import Button from "../../components/ui/Button";
import { EmptyState } from "../../components/ui/EmptyState";
import DonorCard from "../../components/donors/DonorCard";

import type {
  BloodGroup,
} from "../../types/profile.types";

import type {
  DonorSearchResult,
} from "../../types/donor.types";

import NearbyDonorsScreen from "./NearbyDonorsScreen";

import { colors } from "../../theme";
import { styles } from "./donor.styles";

interface Props {
  onClose: () => void;
  initialBloodGroup?: BloodGroup;
  initialCity?: string;
}

const RESULT_LIMITS = [10, 20, 50];

export default function FindDonorsScreen({
  onClose,
  initialBloodGroup,
  initialCity,
}: Props) {
  const { authenticatedRequest } = useAuth();

  const [bloodGroup, setBloodGroup] =
    useState<BloodGroup | undefined>(
      initialBloodGroup
    );

  const [city, setCity] =
    useState(initialCity ?? "");

  const [limit, setLimit] = useState(20);

  const [showNearby, setShowNearby] =
    useState(false);

  const [result, setResult] =
    useState<DonorSearchResult | null>(null);

  const [loading, setLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [error, setError] = useState("");

  const requestRef = useRef(authenticatedRequest);
  requestRef.current = authenticatedRequest;

  const searchLock = useRef(false);
  const searchVersion = useRef(0);
  const cityEdited = useRef(false);
  const mounted = useRef(false);

  // Prefill the user's city for a general search.
  useEffect(() => {
    let active = true;
    mounted.current = true;

    if (initialCity === undefined) {
      void requestRef.current(
        (token) => profileApi.getMe(token)
      )
        .then((profile) => {
          if (
            active &&
            !cityEdited.current
          ) {
            setCity(
              profile.profile?.city ?? ""
            );
          }
        })
        .catch(() => {
          // City is optional, so search can
          // continue without prefilling it.
        });
    }

    return () => {
      active = false;
      mounted.current = false;
      searchVersion.current += 1;
    };
  }, [initialCity]);

  const search = async () => {
    if (searchLock.current) return;

    if (!bloodGroup) {
      setError(
        "Please select a required blood group."
      );
      return;
    }

    const normalizedCity = city.trim();

    if (
      normalizedCity.length === 1 ||
      normalizedCity.length > 100
    ) {
      setError(
        "Enter a valid city or leave it empty."
      );
      return;
    }

    cityEdited.current = true;
    searchLock.current = true;

    const version = ++searchVersion.current;

    Keyboard.dismiss();

    setLoading(true);
    setError("");
    setHasSearched(true);
    setResult(null);

    try {
      const data = await authenticatedRequest(
        (token) =>
          donorApi.search(
            {
              bloodGroup,
              city: normalizedCity || undefined,
              limit,
            },
            token
          )
      );

      if (
        mounted.current &&
        version === searchVersion.current
      ) {
        setResult(data);
      }
    } catch (err) {
      if (
        mounted.current &&
        version === searchVersion.current
      ) {
        setError(
          err instanceof Error
            ? err.message
            : "Unable to search for donors"
        );
      }
    } finally {
      searchLock.current = false;

      if (
        mounted.current &&
        version === searchVersion.current
      ) {
        setLoading(false);
      }
    }
  };

  const resetResults = () => {
    setResult(null);
    setHasSearched(false);
    setError("");
  };

  const changeBloodGroup = (
    value: BloodGroup
  ) => {
    if (searchLock.current) return;

    setBloodGroup(value);
    resetResults();
  };

  const changeCity = (value: string) => {
    if (searchLock.current) return;

    cityEdited.current = true;
    setCity(value);
    resetResults();
  };

  const changeLimit = (value: number) => {
    if (searchLock.current) return;

    setLimit(value);
    resetResults();
  };

  const openNearbySearch = () => {
    if (searchLock.current) return;

    Keyboard.dismiss();
    setShowNearby(true);
  };

  const requestedBloodGroup =
    BLOOD_GROUPS.find(
      (group) =>
        group.value ===
        result?.metadata.requestedBloodGroup
    )?.label;

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Pressable
          style={styles.backButton}
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel="Go back"
        >
          <Ionicons
            name="arrow-back"
            size={24}
            color={colors.primary}
          />
        </Pressable>

        <Text style={styles.title}>
          Find donors
        </Text>
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={
          Platform.OS === "ios"
            ? "padding"
            : "height"
        }
      >
        <FlatList
          data={result?.donors ?? []}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}

          ListHeaderComponent={
            <View style={styles.form}>
              <Text style={styles.subtitle}>
                Discover potentially compatible
                blood donors in your area.
              </Text>

              {/* Nearby donor search */}
              <Button
                title="Find donors near me"
                variant="outline"
                onPress={openNearbySearch}
                disabled={loading}
              />

              <View style={styles.divider} />

              <Text style={styles.sectionTitle}>
                Search by city
              </Text>

              {/* Blood group selection */}
              <View style={styles.field}>
                <Text style={styles.label}>
                  Required blood group
                </Text>

                <View style={styles.bloodGroupGrid}>
                  {BLOOD_GROUPS.map((group) => {
                    const selected =
                      bloodGroup === group.value;

                    return (
                      <Pressable
                        key={group.value}
                        disabled={loading}
                        accessibilityRole="radio"
                        accessibilityLabel={group.label}
                        accessibilityState={{
                          selected,
                        }}
                        onPress={() =>
                          changeBloodGroup(
                            group.value
                          )
                        }
                        style={[
                          styles.bloodGroupCard,
                          selected &&
                            styles.bloodGroupSelected,
                        ]}
                      >
                        <Ionicons
                          name="water"
                          size={23}
                          color={
                            selected
                              ? colors.white
                              : colors.primary
                          }
                        />

                        <Text
                          style={[
                            styles.bloodGroupText,
                            selected &&
                              styles.selectedText,
                          ]}
                        >
                          {group.label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              {/* City */}
              <View style={styles.field}>
                <Text style={styles.label}>
                  City (optional)
                </Text>

                <View style={styles.inputContainer}>
                  <Ionicons
                    name="location-outline"
                    size={22}
                    color={colors.primary}
                  />

                  <TextInput
                    style={styles.input}
                    placeholder="Enter your city"
                    placeholderTextColor={
                      colors.textMuted
                    }
                    value={city}
                    onChangeText={changeCity}
                    autoCapitalize="words"
                    maxLength={100}
                    editable={!loading}
                    returnKeyType="search"
                    onSubmitEditing={() =>
                      void search()
                    }
                  />

                  {city.length > 0 && (
                    <Pressable
                      disabled={loading}
                      onPress={() => changeCity("")}
                      accessibilityLabel="Clear city"
                    >
                      <Ionicons
                        name="close-circle"
                        size={21}
                        color={colors.textMuted}
                      />
                    </Pressable>
                  )}
                </View>

                <Text style={styles.subtitle}>
                  Leave empty to search all cities.
                </Text>
              </View>

              {/* Top-K limit */}
              <View style={styles.field}>
                <Text style={styles.label}>
                  Maximum results
                </Text>

                <View style={styles.options}>
                  {RESULT_LIMITS.map((value) => {
                    const selected =
                      limit === value;

                    return (
                      <Pressable
                        key={value}
                        disabled={loading}
                        onPress={() =>
                          changeLimit(value)
                        }
                        style={[
                          styles.option,
                          selected &&
                            styles.optionSelected,
                        ]}
                      >
                        <Text
                          style={[
                            styles.optionText,
                            selected &&
                              styles.selectedText,
                          ]}
                        >
                          {value}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              <Button
                title="Find compatible donors"
                onPress={search}
                loading={loading}
                disabled={
                  !bloodGroup || loading
                }
              />

              {error ? (
                <Text style={styles.error}>
                  {error}
                </Text>
              ) : null}

              {/* Medical disclaimer */}
              <View style={styles.disclaimer}>
                <Ionicons
                  name="information-circle-outline"
                  size={22}
                  color={colors.textSecondary}
                />

                <Text style={styles.caption}>
                  BloodLink provides preliminary
                  red blood cell matching.
                  Healthcare professionals must
                  verify donor eligibility and
                  transfusion compatibility.
                </Text>
              </View>

              {/* Search metadata */}
              {result && (
                <>
                  <View style={styles.divider} />

                  <View style={styles.resultsHeader}>
                    <Text style={styles.sectionTitle}>
                      Matching donors
                    </Text>

                    <Text style={styles.count}>
                      {result.metadata.totalMatched}
                      {" "}found
                    </Text>
                  </View>

                  <View style={styles.summary}>
                    <Text style={styles.summaryText}>
                      Showing{" "}
                      {result.metadata.returned}
                      {" "}of{" "}
                      {result.metadata.totalMatched}
                      {" "}matching donors for{" "}
                      {requestedBloodGroup}
                      {result.metadata.city
                        ? ` in ${result.metadata.city}`
                        : ""}
                      .
                    </Text>

                    <Text style={styles.label}>
                      Potential donor blood groups
                    </Text>

                    <View style={styles.compatibleGroups}>
                      {result.metadata.compatibleBloodGroups
                        .map((value) => {
                          const group =
                            BLOOD_GROUPS.find(
                              (item) =>
                                item.value === value
                            );

                          return (
                            <View
                              key={value}
                              style={
                                styles.compatibleBadge
                              }
                            >
                              <Text
                                style={
                                  styles.compatibleText
                                }
                              >
                                {group?.label ?? value}
                              </Text>
                            </View>
                          );
                        })}
                    </View>
                  </View>
                </>
              )}
            </View>
          }

          renderItem={({ item }) => (
            <DonorCard donor={item} />
          )}

          ListEmptyComponent={
            loading ? (
              <View style={styles.loading}>
                <ActivityIndicator
                  size="large"
                  color={colors.primary}
                />

                <Text style={styles.subtitle}>
                  Finding compatible donors...
                </Text>
              </View>
            ) : error ? undefined : hasSearched ? (
              <EmptyState
                icon="people-outline"
                title="No matching donors"
                description="Try another city or remove the city filter to expand your search."
              />
            ) : (
              <EmptyState
                icon="search-outline"
                title="Find your match"
                description="Select the required blood group and search for available donors."
              />
            )
          }
        />
      </KeyboardAvoidingView>

      {/* Nearby donor discovery modal */}
      <Modal
        visible={showNearby}
        animationType="slide"
        presentationStyle="fullScreen"
        onRequestClose={() =>
          setShowNearby(false)
        }
      >
        {showNearby && (
          <NearbyDonorsScreen
            onClose={() =>
              setShowNearby(false)
            }
            initialBloodGroup={bloodGroup}
          />
        )}
      </Modal>
    </SafeAreaView>
  );
}