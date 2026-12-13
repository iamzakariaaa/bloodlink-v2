import {
  useMemo,
  useState,
} from "react";

import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Modal,
  ActivityIndicator,
} from "react-native";

import { WebView } from "react-native-webview";

import type {
  WebViewMessageEvent,
} from "react-native-webview";

import {
  SafeAreaView,
} from "react-native-safe-area-context";

import { Ionicons } from "@expo/vector-icons";

import { colors } from "../../theme";

export interface HospitalCoordinates {
  latitude: number;
  longitude: number;
}

interface Props {
  value: HospitalCoordinates | null;

  onChange: (
    coordinates: HospitalCoordinates | null
  ) => void;

  disabled?: boolean;
}

// GENERATE THE INTERACTIVE MAP
function createLocationPickerHtml(
  initialCoordinates: HospitalCoordinates
): string {
  return `
<!DOCTYPE html>
<html>
<head>
  <meta
    name="viewport"
    content="width=device-width, initial-scale=1.0,
    maximum-scale=1.0, user-scalable=no"
  />

  <link
    rel="stylesheet"
    href="https://cdn.jsdelivr.net/npm/maplibre-gl@5.6.1/dist/maplibre-gl.css"
  />

  <script
    src="https://cdn.jsdelivr.net/npm/maplibre-gl@5.6.1/dist/maplibre-gl.js"
  ></script>

  <style>
    html, body, #map {
      width: 100%;
      height: 100%;
      margin: 0;
      padding: 0;
    }
  </style>
</head>

<body>
  <div id="map"></div>

  <script>
    const initial = ${JSON.stringify(initialCoordinates)};

    function sendMessage(data) {
      window.ReactNativeWebView.postMessage(
        JSON.stringify(data)
      );
    }

    try {
      const map = new maplibregl.Map({
        container: "map",

        style:
          "https://tiles.openfreemap.org/styles/liberty",

        center: [
          initial.longitude,
          initial.latitude
        ],

        zoom: 13
      });

      map.addControl(
        new maplibregl.NavigationControl({
          showCompass: false
        }),
        "top-right"
      );

      let marker = null;

      map.on("load", () => {
        sendMessage({
          type: "MAP_READY"
        });
      });

      map.on("click", (event) => {
        const latitude = event.lngLat.lat;

        const longitude =
          event.lngLat.wrap().lng;

        if (!marker) {
          marker = new maplibregl.Marker({
            color: "#DC2626"
          })
          .setLngLat([longitude, latitude])
          .addTo(map);
        } else {
          marker.setLngLat([
            longitude,
            latitude
          ]);
        }

        sendMessage({
          type: "LOCATION_SELECTED",

          latitude: latitude,

          longitude: longitude
        });
      });

    } catch (error) {
      sendMessage({
        type: "MAP_ERROR"
      });
    }
  </script>
</body>
</html>
`;
}

export default function HospitalLocationPicker({
  value,
  onChange,
  disabled = false,
}: Props) {
  const [visible, setVisible] =
    useState(false);

  const [mapReady, setMapReady] =
    useState(false);

  const [mapError, setMapError] =
    useState(false);

  const [selected, setSelected] =
    useState<HospitalCoordinates | null>(
      null
    );

  // INITIAL MAP CENTER — FES
  const [initialCoordinates, setInitialCoordinates] =
    useState<HospitalCoordinates>({
      latitude: 34.0331,
      longitude: -5.0003,
    });

  const html = useMemo(
    () =>
      createLocationPickerHtml(
        initialCoordinates
      ),
    [initialCoordinates]
  );

  function openPicker() {
    setMapReady(false);
    setMapError(false);
    setSelected(null);

    if (value) {
      setInitialCoordinates(value);
    }

    setVisible(true);
  }

  function handleMapMessage(
    event: WebViewMessageEvent
  ) {
    try {
      const data = JSON.parse(
        event.nativeEvent.data
      );

      if (data.type === "MAP_READY") {
        setMapReady(true);
        return;
      }

      if (data.type === "MAP_ERROR") {
        setMapError(true);
        return;
      }

      if (
        data.type !== "LOCATION_SELECTED"
      ) {
        return;
      }

      const {
        latitude,
        longitude,
      } = data;

      // VALIDATE UNTRUSTED WEBVIEW DATA
      if (
        typeof latitude !== "number" ||
        typeof longitude !== "number" ||
        !Number.isFinite(latitude) ||
        !Number.isFinite(longitude) ||
        latitude < -90 ||
        latitude > 90 ||
        longitude < -180 ||
        longitude > 180
      ) {
        return;
      }

      setSelected({
        latitude,
        longitude,
      });

    } catch {
      console.warn(
        "Invalid location picker message"
      );
    }
  }

  function confirmLocation() {
    if (!selected) {
      return;
    }

    onChange(selected);

    setVisible(false);
  }

  return (
    <View style={styles.container}>
      <Text style={styles.label}>
        Hospital location (optional)
      </Text>

      <Pressable
        style={styles.locationButton}
        onPress={openPicker}
        disabled={disabled}
        accessibilityRole="button"
      >
        <View style={styles.locationIcon}>
          <Ionicons
            name={
              value
                ? "checkmark-circle"
                : "location-outline"
            }
            size={25}
            color={
              value
                ? "#16A34A"
                : colors.primary
            }
          />
        </View>

        <View style={styles.locationContent}>
          <Text style={styles.locationTitle}>
            {value
              ? "Hospital location selected"
              : "Select hospital on map"}
          </Text>

          <Text style={styles.locationSubtitle}>
            {value
              ? `${value.latitude.toFixed(5)}, ` +
                `${value.longitude.toFixed(5)}`
              : "Help us find compatible donors nearby"}
          </Text>
        </View>

        <Ionicons
          name="chevron-forward"
          size={20}
          color={colors.textMuted}
        />
      </Pressable>

      {value && (
        <Pressable
          disabled={disabled}
          onPress={() => onChange(null)}
        >
          <Text style={styles.removeText}>
            Remove selected location
          </Text>
        </Pressable>
      )}

      <Text style={styles.hint}>
        Select the hospital or donation facility,
        not the patient's home or your personal
        location.
      </Text>

      <Modal
        visible={visible}
        animationType="slide"
        onRequestClose={() =>
          setVisible(false)
        }
      >
        <SafeAreaView style={styles.modal}>
          {/* MAP HEADER */}
          <View style={styles.modalHeader}>
            <Pressable
              onPress={() =>
                setVisible(false)
              }
              accessibilityLabel="Close map"
            >
              <Ionicons
                name="arrow-back"
                size={25}
                color={colors.primary}
              />
            </Pressable>

            <View style={styles.modalHeaderText}>
              <Text style={styles.modalTitle}>
                Select hospital location
              </Text>

              <Text style={styles.hint}>
                Tap the hospital on the map.
              </Text>
            </View>
          </View>

          {/* INTERACTIVE MAP */}
          <View style={styles.mapContainer}>
            <WebView
              source={{ html }}
              originWhitelist={["*"]}
              javaScriptEnabled
              domStorageEnabled
              onMessage={handleMapMessage}
              onError={() => setMapError(true)}
              onShouldStartLoadWithRequest={
                (navigation) =>
                  navigation.url === "about:blank" ||
                  navigation.url.startsWith(
                    "data:text/html"
                  )
              }
              style={styles.map}
            />

            {!mapReady && !mapError && (
              <View
                style={styles.loadingOverlay}
                pointerEvents="none"
              >
                <ActivityIndicator
                  size="large"
                  color={colors.primary}
                />

                <Text style={styles.hint}>
                  Loading map...
                </Text>
              </View>
            )}

            {mapError && (
              <View style={styles.loadingOverlay}>
                <Text style={styles.locationTitle}>
                  Unable to load map
                </Text>

                <Text style={styles.hint}>
                  Close the map and try again.
                  You can still publish without
                  a location.
                </Text>
              </View>
            )}
          </View>

          {/* CONFIRMATION SECTION */}
          <View style={styles.footer}>
            <Text style={styles.locationTitle}>
              {selected
                ? "Location selected"
                : "No location selected"}
            </Text>

            <Text style={styles.hint}>
              {selected
                ? `Latitude: ${selected.latitude.toFixed(5)}\n` +
                  `Longitude: ${selected.longitude.toFixed(5)}`
                : "Tap the map to place a marker."}
            </Text>

            <Pressable
              disabled={!selected || mapError}
              onPress={confirmLocation}
              style={[
                styles.confirmButton,

                (!selected || mapError) &&
                  styles.disabledButton,
              ]}
            >
              <Text style={styles.confirmText}>
                Confirm hospital location
              </Text>
            </Pressable>
          </View>
        </SafeAreaView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 9,
    marginBottom: 16,
  },

  label: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.text,
  },

  locationButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
    borderRadius: 12,
  },

  locationIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "#FEE2E2",
    alignItems: "center",
    justifyContent: "center",
  },

  locationContent: {
    flex: 1,
    gap: 4,
  },

  locationTitle: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.text,
  },

  locationSubtitle: {
    fontSize: 12,
    color: colors.textMuted,
  },

  hint: {
    fontSize: 12,
    lineHeight: 18,
    color: colors.textMuted,
  },

  removeText: {
    fontSize: 12,
    color: colors.primary,
    fontWeight: "500",
  },

  modal: {
    flex: 1,
    backgroundColor: colors.background,
  },

  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    padding: 18,
    gap: 15,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },

  modalHeaderText: {
    flex: 1,
    gap: 4,
  },

  modalTitle: {
    fontSize: 19,
    fontWeight: "700",
    color: colors.text,
  },

  mapContainer: {
    flex: 1,
  },

  map: {
    flex: 1,
  },

  loadingOverlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: colors.background,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
    gap: 12,
  },

  footer: {
    padding: 20,
    gap: 12,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },

  confirmButton: {
    backgroundColor: colors.primary,
    padding: 15,
    borderRadius: 12,
    alignItems: "center",
  },

  disabledButton: {
    opacity: 0.4,
  },

  confirmText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "600",
  },
});