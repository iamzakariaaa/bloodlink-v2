import { useState, useRef } from "react";

import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Pressable,
  ActivityIndicator,
  Alert
} from "react-native";

import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";

import { useAuth } from "../../context/AuthContext";
import { donorApi } from "../../api/donor.api";
import { getCurrentCoordinates } from "../../utils/location";

import Button from "../../components/ui/Button";

import {
  NearbyDonorCard,
} from "../../components/donors/NearbyDonorCard";

import { BLOOD_GROUPS } from "../../constants/bloodGroups";
import { SEARCH_RADII } from "../../constants/distance.constants";

import {
  colors,
  spacing,
  radius,
} from "../../theme";

import type { BloodGroup } from "../../types/profile.types";

import type {
  NearbyDonorSearchResult,
} from "../../types/donor.types";

interface Props {
  onClose: () => void;
  initialBloodGroup?: BloodGroup;
  initialRadiusKm?: number;
}

export default function NearbyDonorsScreen({
  onClose,
  initialBloodGroup,
  initialRadiusKm = 10,
}: Props)  {
  const { authenticatedRequest } = useAuth();

  const [bloodGroup, setBloodGroup] =
    useState<BloodGroup>(
      initialBloodGroup ?? "A_POSITIVE"
    );

  const [radiusKm, setRadiusKm] =
    useState(initialRadiusKm);

  const [limit, setLimit] = useState(20);

  const [loading, setLoading] = useState(false);
  const [loadingMessage, setLoadingMessage] =
    useState("");

  const [error, setError] = useState("");

  const [result, setResult] =
    useState<NearbyDonorSearchResult | null>(null);

  const busyRef = useRef(false);

  async function handleSearch() {
    if (busyRef.current) return;

    busyRef.current = true;

    setLoading(true);
    setError("");
    setResult(null);

    try {
      setLoadingMessage("Getting your location...");

      const coordinates =
        await getCurrentCoordinates();

      setLoadingMessage("Finding nearby donors...");

      const data = await authenticatedRequest(
        (token) =>
          donorApi.searchNearby(
            {
              bloodGroup,
              latitude: coordinates.latitude,
              longitude: coordinates.longitude,
              radiusKm,
              limit,
            },
            token
          )
      );
      if (!data?.metadata || !Array.isArray(data.donors)) {
        throw new Error("Invalid nearby donor search response.");
        }

        setResult(data);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to find nearby donors."
      );
    } finally {
      setLoading(false);
      setLoadingMessage("");
      busyRef.current = false;
    }
  }

  function clearResults() {
    setResult(null);
    setError("");
  }

  const renderHeader = () => (
    <View style={styles.form}>
      <Text style={styles.description}>
        Discover compatible blood donors around
        your current location.
      </Text>

      <View style={styles.locationBox}>
        <View style={styles.locationIcon}>
          <Ionicons
            name="locate-outline"
            size={25}
            color={colors.primary}
          />
        </View>

        <View style={styles.locationInfo}>
          <Text style={styles.locationTitle}>
            Search location
          </Text>

          <Text style={styles.secondary}>
            Use my current location
          </Text>
        </View>
      </View>

      <Text style={styles.label}>
        Required blood group
      </Text>

      <View style={styles.bloodGrid}>
        {BLOOD_GROUPS.map((group) => {
          const selected = bloodGroup === group.value;

          return (
            <Pressable
              key={group.value}
              disabled={loading}
              onPress={() => {
                setBloodGroup(group.value);
                clearResults();
              }}
              style={[
                styles.bloodOption,
                selected && styles.selectedOption,
              ]}
            >
              <Text
                style={[
                  styles.optionText,
                  selected && styles.selectedText,
                ]}
              >
                {group.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <Text style={styles.label}>
        Search radius
      </Text>

      <View style={styles.optionsRow}>
        {SEARCH_RADII.map((value) => (
          <Pressable
            key={value}
            disabled={loading}
            onPress={() => {
              setRadiusKm(value);
              clearResults();
            }}
            style={[
              styles.option,
              radiusKm === value &&
                styles.selectedOption,
            ]}
          >
            <Text
              style={[
                styles.optionText,
                radiusKm === value &&
                  styles.selectedText,
              ]}
            >
              {value} km
            </Text>
          </Pressable>
        ))}
      </View>

      <Text style={styles.label}>
        Maximum results
      </Text>

      <View style={styles.optionsRow}>
        {[10, 20, 50].map((value) => (
          <Pressable
            key={value}
            disabled={loading}
            onPress={() => {
              setLimit(value);
              clearResults();
            }}
            style={[
              styles.option,
              limit === value &&
                styles.selectedOption,
            ]}
          >
            <Text
              style={[
                styles.optionText,
                limit === value &&
                  styles.selectedText,
              ]}
            >
              {value}
            </Text>
          </Pressable>
        ))}
      </View>

      <Button
        title="Find nearby donors"
        onPress={handleSearch}
        loading={loading}
        disabled={loading}
      />

      {result && (
        <View style={styles.resultsHeader}>
          <Text style={styles.resultsTitle}>
            Nearby donors
          </Text>

          <Text style={styles.secondary}>
            {result.metadata.returned} results
          </Text>
        </View>
      )}
    </View>
  );

  const renderEmpty = () => {
    if (loading) {
      return (
        <View style={styles.empty}>
          <ActivityIndicator
            size="large"
            color={colors.primary}
          />

          <Text style={styles.secondary}>
            {loadingMessage}
          </Text>
        </View>
      );
    }

    if (error) {
      return (
        <View style={styles.empty}>
          <Ionicons
            name="alert-circle-outline"
            size={45}
            color={colors.primary}
          />

          <Text style={styles.emptyTitle}>
            Search failed
          </Text>

          <Text style={styles.centerText}>
            {error}
          </Text>

          <Button
            title="Try again"
            variant="outline"
            onPress={handleSearch}
          />
        </View>
      );
    }

    if (result) {
      return (
        <View style={styles.empty}>
          <Ionicons
            name="people-outline"
            size={48}
            color={colors.textMuted}
          />

          <Text style={styles.emptyTitle}>
            No nearby donors found
          </Text>

          <Text style={styles.centerText}>
            Try increasing your search radius
            to find more compatible donors.
          </Text>
        </View>
      );
    }

    return (
      <View style={styles.empty}>
        <Ionicons
          name="location-outline"
          size={48}
          color={colors.primary}
        />

        <Text style={styles.emptyTitle}>
          Find donors around you
        </Text>

        <Text style={styles.centerText}>
          Select a blood group and search radius
          to discover nearby donors.
        </Text>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Pressable
          onPress={onClose}
          accessibilityLabel="Go back"
          style={styles.backButton}
        >
          <Ionicons
            name="arrow-back"
            size={25}
            color={colors.text}
          />
        </Pressable>

        <Text style={styles.heading}>
          Find nearby donors
        </Text>
      </View>

      <FlatList
        data={result?.donors ?? []}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <NearbyDonorCard donor={item} />
        )}
        ListHeaderComponent={renderHeader()}
        ListEmptyComponent={renderEmpty}
        ItemSeparatorComponent={() => (
          <View style={{ height: spacing.md }} />
        )}
        ListFooterComponent={
          result && result.donors.length > 0 ? (
            <Text style={styles.privacyText}>
              Distances are approximate.
              Compatibility is subject to medical
              screening and confirmation.
            </Text>
          ) : undefined
        }
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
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
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },

  backButton: {
    padding: spacing.xs,
  },

  heading: {
    fontSize: 22,
    fontWeight: "700",
    color: colors.text,
    flex: 1,
  },

  content: {
    padding: spacing.lg,
    paddingBottom: spacing.xxl,
  },

  form: {
    gap: spacing.md,
    marginBottom: spacing.lg,
  },

  description: {
    color: colors.textSecondary,
    fontSize: 14,
    lineHeight: 21,
  },

  locationBox: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.md,
    gap: spacing.md,
  },

  locationIcon: {
    width: 45,
    height: 45,
    borderRadius: radius.md,
    backgroundColor: colors.primaryLight,
    justifyContent: "center",
    alignItems: "center",
  },

  locationInfo: {
    flex: 1,
    gap: 4,
  },

  locationTitle: {
    fontSize: 15,
    fontWeight: "600",
    color: colors.text,
  },

  secondary: {
    fontSize: 13,
    color: colors.textSecondary,
  },

  label: {
    fontSize: 15,
    fontWeight: "600",
    color: colors.text,
  },

  bloodGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
  },

  bloodOption: {
    width: "23%",
    minHeight: 48,
    flexGrow: 1,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    alignItems: "center",
    justifyContent: "center",
  },

  optionsRow: {
    flexDirection: "row",
    gap: spacing.sm,
  },

  option: {
    flex: 1,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    alignItems: "center",
    justifyContent: "center",
  },

  selectedOption: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },

  optionText: {
    fontSize: 13,
    fontWeight: "600",
    color: colors.text,
  },

  selectedText: {
    color: "#FFFFFF",
  },

  resultsHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: spacing.md,
  },

  resultsTitle: {
    fontSize: 19,
    fontWeight: "700",
    color: colors.text,
  },

  empty: {
    alignItems: "center",
    paddingVertical: spacing.xl,
    gap: spacing.md,
  },

  emptyTitle: {
    color: colors.text,
    fontSize: 17,
    fontWeight: "600",
    textAlign: "center",
  },

  centerText: {
    color: colors.textSecondary,
    fontSize: 14,
    lineHeight: 21,
    textAlign: "center",
  },

  privacyText: {
    marginTop: spacing.lg,
    fontSize: 12,
    lineHeight: 18,
    color: colors.textMuted,
    textAlign: "center",
  },
});