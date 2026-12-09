import {
  useMemo,
  useState,
  useRef,
  useEffect,
  useCallback,
} from "react";

import {
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
  Pressable,
  Modal,
} from "react-native";

import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";

import WebView from "react-native-webview";

import type {
  WebViewMessageEvent,
  ShouldStartLoadRequest,
} from "react-native-webview/lib/WebViewTypes";

import { useFocusEffect } from "@react-navigation/native";

import Button from "../../components/ui/Button";

import NearbyDonorsScreen from "../donors/NearbyDonorsScreen";

import { useAuth } from "../../context/AuthContext";
import { donorApi } from "../../api/donor.api";

import { getCurrentCoordinates } from "../../utils/location";
import { createMapHtml } from "../../utils/mapHtml";

import { SEARCH_RADII } from "../../constants/distance.constants";

import type { Coordinates } from "../../types/location.types";
import type { DonorMapMarker } from "../../types/donor.types";

import {
  colors,
  spacing,
  radius,
} from "../../theme";

export default function MapScreen() {
  const { authenticatedRequest } = useAuth();

  const requestRef = useRef(authenticatedRequest);
  requestRef.current = authenticatedRequest;

  const webViewRef = useRef<WebView<{}> | null>(null);

  const [coordinates, setCoordinates] =
    useState<Coordinates | null>(null);

  const [donorMarkers, setDonorMarkers] =
    useState<DonorMapMarker[]>([]);

  const [markerError, setMarkerError] =
    useState("");

  const [radiusKm, setRadiusKm] = useState(10);

  const [loading, setLoading] = useState(false);
  const [mapLoading, setMapLoading] = useState(true);

  const [error, setError] = useState("");
  const [mapError, setMapError] = useState(false);
  const [mapVersion, setMapVersion] = useState(0);

  const [showNearby, setShowNearby] = useState(false);

  // Load nearby donor markers.
  useFocusEffect(
    useCallback(() => {
      if (!coordinates || showNearby) return;

      let active = true;

      setDonorMarkers([]);
      setMarkerError("");

      const timeout = setTimeout(() => {
        void loadDonorMarkers();
      }, 400);

      async function loadDonorMarkers() {
        if (!coordinates) return;

        try {
          const result = await requestRef.current(
            (token) =>
              donorApi.searchNearby(
                {
                  // AB+ includes all compatible
                  // red blood cell donor groups.
                  bloodGroup: "AB_POSITIVE",
                  latitude: coordinates.latitude,
                  longitude: coordinates.longitude,
                  radiusKm,
                  limit: 50,
                },
                token
              )
          );

          if (!active) return;

          if (!Array.isArray(result.mapMarkers)) {
            throw new Error(
              "Invalid donor marker response."
            );
          }

          setDonorMarkers(result.mapMarkers);
        } catch (err) {
          if (!active) return;

          setDonorMarkers([]);

          setMarkerError(
            err instanceof Error
              ? err.message
              : "Unable to load donor markers."
          );
        }
      }

      return () => {
        active = false;
        clearTimeout(timeout);
      };
    }, [
      coordinates,
      radiusKm,
      showNearby,
      mapVersion,
    ])
  );

  // Synchronize donor markers with the WebView.
  const syncDonorMarkers = useCallback(() => {
    const data = JSON.stringify(donorMarkers);

    webViewRef.current?.injectJavaScript(`
      if (typeof window.setDonorMarkers === "function") {
        window.setDonorMarkers(${data});
      }
      true;
    `);
  }, [donorMarkers]);

  useEffect(() => {
    syncDonorMarkers();
  }, [syncDonorMarkers]);

  // Retrieve the user's approximate location.
  async function locateUser() {
    if (loading) return;

    try {
      setLoading(true);
      setError("");
      setMarkerError("");
      setMapError(false);

      const position = await getCurrentCoordinates();

      setDonorMarkers([]);
      setCoordinates(position);

      setMapLoading(true);
      setMapVersion((previous) => previous + 1);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to retrieve your location."
      );
    } finally {
      setLoading(false);
    }
  }

  // Update the geographic search radius.
  function changeRadius(value: number) {
    if (value === radiusKm) return;

    setDonorMarkers([]);
    setMarkerError("");

    setRadiusKm(value);
    setMapLoading(true);
    setMapError(false);
  }

  // Handle WebView navigation.
  function handleNavigation(
    request: ShouldStartLoadRequest
  ): boolean {
    return (
      request.url === "about:blank" ||
      request.url.startsWith("data:text/html")
    );
  }

  // Handle messages received from the map.
  function handleMapMessage(
    event: WebViewMessageEvent
  ) {
    if (event.nativeEvent.data === "MAP_READY") {
      syncDonorMarkers();
    }
  }

  const mapSource = useMemo(() => {
    if (!coordinates) return null;

    return {
      html: createMapHtml(coordinates, radiusKm),
    };
  }, [coordinates, radiusKm]);

  return (
    <SafeAreaView
      edges={["top", "left", "right"]}
      style={styles.container}
    >
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headingRow}>
          <View style={styles.headingIcon}>
            <Ionicons
              name="map-outline"
              size={25}
              color={colors.primary}
            />
          </View>

          <View style={styles.headingContent}>
            <Text style={styles.heading}>
              Donor Map
            </Text>

            <Text style={styles.subtitle}>
              Discover donors around you
            </Text>
          </View>
        </View>
      </View>

      {/* Interactive map */}
      <View style={styles.mapContainer}>
        {!mapSource ? (
          <View style={styles.emptyMap}>
            <View style={styles.emptyIcon}>
              <Ionicons
                name="location-outline"
                size={52}
                color={colors.primary}
              />
            </View>

            <Text style={styles.emptyTitle}>
              Explore your area
            </Text>

            <Text style={styles.centerText}>
              Enable location access to view your
              approximate position and search area.
            </Text>

            <Button
              title="Show my location"
              onPress={locateUser}
              loading={loading}
              disabled={loading}
            />

            {error ? (
              <Text style={styles.error}>
                {error}
              </Text>
            ) : null}
          </View>
        ) : mapError ? (
          <View style={styles.emptyMap}>
            <Ionicons
              name="cloud-offline-outline"
              size={48}
              color={colors.primary}
            />

            <Text style={styles.emptyTitle}>
              Unable to load map
            </Text>

            <Text style={styles.centerText}>
              Check your internet connection
              and try again.
            </Text>

            <Button
              title="Reload map"
              onPress={() => {
                setDonorMarkers([]);
                setMarkerError("");
                setMapError(false);
                setMapLoading(true);

                setMapVersion(
                  (previous) => previous + 1
                );
              }}
            />
          </View>
        ) : (
          <>
            <WebView<{}>
              ref={webViewRef}
              key={mapVersion}
              source={mapSource}
              originWhitelist={["*"]}
              javaScriptEnabled
              domStorageEnabled
              mixedContentMode="never"
              allowFileAccess={false}
              setSupportMultipleWindows={false}
              onShouldStartLoadWithRequest={handleNavigation}
              style={styles.webview}
              onLoadEnd={() => {
                setMapLoading(false);
                syncDonorMarkers();
              }}
              onMessage={handleMapMessage}
              onError={() => {
                setMapLoading(false);
                setMapError(true);
              }}
              onHttpError={() => {
                setMapLoading(false);
                setMapError(true);
              }}
            />

            {mapLoading && (
              <View style={styles.mapLoading}>
                <ActivityIndicator
                  size="large"
                  color={colors.primary}
                />

                <Text style={styles.subtitle}>
                  Loading map...
                </Text>
              </View>
            )}

            <Pressable
              style={styles.recenterButton}
              accessibilityLabel="Update my location"
              disabled={loading}
              onPress={locateUser}
            >
              {loading ? (
                <ActivityIndicator
                  color={colors.primary}
                />
              ) : (
                <Ionicons
                  name="locate-outline"
                  size={25}
                  color={colors.primary}
                />
              )}
            </Pressable>
          </>
        )}
      </View>

      {/* Search controls */}
      <View style={styles.controls}>
        <View style={styles.radiusHeader}>
          <Text style={styles.label}>
            Search radius
          </Text>

          <Text style={styles.radiusValue}>
            {radiusKm} km
          </Text>
        </View>

        <View style={styles.radiusOptions}>
          {SEARCH_RADII.map((value) => {
            const selected = value === radiusKm;

            return (
              <Pressable
                key={value}
                accessibilityRole="radio"
                accessibilityState={{ selected }}
                onPress={() => changeRadius(value)}
                style={[
                  styles.radiusOption,
                  selected && styles.radiusSelected,
                ]}
              >
                <Text
                  style={[
                    styles.radiusText,
                    selected && styles.selectedText,
                  ]}
                >
                  {value} km
                </Text>
              </Pressable>
            );
          })}
        </View>

        {/* Location privacy */}
        <View style={styles.privacyBox}>
          <Ionicons
            name="shield-checkmark-outline"
            size={23}
            color={colors.primary}
          />

          <Text style={styles.privacyText}>
            Red markers represent approximate donor
            areas. Exact donor locations are not
            displayed.
          </Text>
        </View>

        {coordinates && error ? (
          <Text style={styles.error}>
            {error}
          </Text>
        ) : null}

        {coordinates && markerError ? (
          <Text style={styles.error}>
            {markerError}
          </Text>
        ) : null}

        <Button
          title="Find nearby donors"
          onPress={() => setShowNearby(true)}
          disabled={!coordinates || loading}
        />
      </View>

      {/* Nearby donor search */}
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
            initialRadiusKm={radiusKm}
            onClose={() =>
              setShowNearby(false)
            }
          />
        )}
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },

  header: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },

  headingRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
  },

  headingIcon: {
    width: 48,
    height: 48,
    borderRadius: radius.md,
    backgroundColor: colors.primaryLight,
    justifyContent: "center",
    alignItems: "center",
  },

  headingContent: {
    flex: 1,
    gap: 4,
  },

  heading: {
    fontSize: 24,
    fontWeight: "700",
    color: colors.text,
  },

  subtitle: {
    fontSize: 13,
    color: colors.textSecondary,
  },

  mapContainer: {
    flex: 1,
    marginHorizontal: spacing.lg,
    borderRadius: radius.lg,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },

  webview: {
    flex: 1,
    backgroundColor: colors.surface,
  },

  emptyMap: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: spacing.lg,
    gap: spacing.md,
  },

  emptyIcon: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: colors.primaryLight,
    alignItems: "center",
    justifyContent: "center",
  },

  emptyTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: colors.text,
    textAlign: "center",
  },

  centerText: {
    fontSize: 14,
    lineHeight: 21,
    color: colors.textSecondary,
    textAlign: "center",
  },

  mapLoading: {
    ...StyleSheet.absoluteFill,
    backgroundColor: colors.surface,
    justifyContent: "center",
    alignItems: "center",
    gap: spacing.md,
  },

  recenterButton: {
    position: "absolute",
    bottom: 36,
    right: 12,
    width: 46,
    height: 46,
    backgroundColor: "#FFFFFF",
    borderRadius: radius.md,
    justifyContent: "center",
    alignItems: "center",
    elevation: 4,
    shadowColor: "#000000",
    shadowOpacity: 0.15,
    shadowRadius: 5,
    shadowOffset: {
      width: 0,
      height: 2,
    },
  },

  controls: {
    padding: spacing.lg,
    gap: spacing.md,
  },

  radiusHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },

  label: {
    fontSize: 16,
    color: colors.text,
    fontWeight: "600",
  },

  radiusValue: {
    fontSize: 17,
    color: colors.primary,
    fontWeight: "700",
  },

  radiusOptions: {
    flexDirection: "row",
    gap: spacing.xs,
  },

  radiusOption: {
    flex: 1,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    alignItems: "center",
  },

  radiusSelected: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },

  radiusText: {
    color: colors.text,
    fontSize: 12,
    fontWeight: "600",
  },

  selectedText: {
    color: "#FFFFFF",
  },

  privacyBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    padding: spacing.md,
    backgroundColor: colors.primaryLight,
    borderRadius: radius.md,
  },

  privacyText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 18,
    color: colors.textSecondary,
  },

  error: {
    fontSize: 13,
    color: colors.primary,
    textAlign: "center",
  },
});