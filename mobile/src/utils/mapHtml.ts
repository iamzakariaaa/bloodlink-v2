import type { Coordinates } from "../types/location.types";

export function createMapHtml(
  coordinates: Coordinates,
  radiusKm: number
): string {
  const { latitude, longitude } = coordinates;

  return `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8" />

        <meta
          name="viewport"
          content="width=device-width, initial-scale=1.0"
        />

        <link
          href="https://cdn.jsdelivr.net/npm/maplibre-gl@5.6.1/dist/maplibre-gl.css"
          rel="stylesheet"
        />

        <script
          src="https://cdn.jsdelivr.net/npm/maplibre-gl@5.6.1/dist/maplibre-gl.js">
        </script>

        <script
          src="https://cdn.jsdelivr.net/npm/@turf/turf@7/turf.min.js">
        </script>

        <style>
          html, body {
            margin: 0;
            padding: 0;
            width: 100%;
            height: 100%;
          }

          #map {
            width: 100%;
            height: 100%;
          }

          .location-marker {
            width: 18px;
            height: 18px;
            background: #2563EB;
            border: 3px solid white;
            border-radius: 50%;
            box-shadow: 0 0 0 7px rgba(37,99,235,0.2);
          }

          .donor-marker {
            width: 40px;
            height: 48px;
            pointer-events: none;
            filter: drop-shadow(
              0 3px 4px rgba(0,0,0,0.22)
            );
          }

          .donor-marker svg {
            width: 100%;
            height: 100%;
          }
        </style>
      </head>

      <body>
        <div id="map"></div>

        <script>
          const center = [
            ${longitude},
            ${latitude}
          ];

          const radiusKm = ${radiusKm};

          const bloodGroupLabels = {
            A_POSITIVE: "A+",
            A_NEGATIVE: "A-",
            B_POSITIVE: "B+",
            B_NEGATIVE: "B-",
            AB_POSITIVE: "AB+",
            AB_NEGATIVE: "AB-",
            O_POSITIVE: "O+",
            O_NEGATIVE: "O-"
          };

          let donorMarkers = [];
          let pendingDonors = [];
          let mapReady = false;

          const map = new maplibregl.Map({
            container: "map",
            style: "https://tiles.openfreemap.org/styles/liberty",
            center: center,
            zoom: 11,
            pitch: 0
          });

          map.addControl(
            new maplibregl.NavigationControl({
              showCompass: false
            }),
            "top-right"
          );

          function renderDonorMarkers(donors) {
            donorMarkers.forEach(function(marker) {
              marker.remove();
            });

            donorMarkers = [];

            const rendered = new Set();

            donors.forEach(function(donor) {
              const label =
                bloodGroupLabels[donor.bloodGroup];

              if (
                !label ||
                !Number.isFinite(donor.latitude) ||
                !Number.isFinite(donor.longitude) ||
                Math.abs(donor.latitude) > 90 ||
                Math.abs(donor.longitude) > 180
              ) {
                return;
              }

              const key = [
                donor.latitude,
                donor.longitude,
                donor.bloodGroup
              ].join(":");

              if (rendered.has(key)) {
                return;
              }

              rendered.add(key);

              const element =
                document.createElement("div");

              element.className = "donor-marker";

              element.setAttribute(
                "aria-label",
                label + " approximate donor location"
              );

              element.innerHTML =
                '<svg viewBox="0 0 40 48" ' +
                'xmlns="http://www.w3.org/2000/svg">' +
                  '<path ' +
                    'd="M20 46 C16 40 2 29 2 19 ' +
                    'C2 9 10 2 20 2 ' +
                    'C30 2 38 9 38 19 ' +
                    'C38 29 24 40 20 46 Z" ' +
                    'fill="#DC2626" ' +
                    'stroke="white" ' +
                    'stroke-width="2" />' +
                  '<text ' +
                    'x="20" y="24" ' +
                    'text-anchor="middle" ' +
                    'font-size="12" ' +
                    'font-weight="700" ' +
                    'font-family="Arial,sans-serif" ' +
                    'fill="white"></text>' +
                '</svg>';

              element.querySelector("text")
                .textContent = label;

              const marker = new maplibregl.Marker({
                element: element,
                anchor: "bottom",
                offset: [0, -10]
              })
                .setLngLat([
                  donor.longitude,
                  donor.latitude
                ])
                .addTo(map);

              donorMarkers.push(marker);
            });
          }

          window.setDonorMarkers = function(donors) {
            pendingDonors = Array.isArray(donors)
              ? donors
              : [];

            if (mapReady) {
              renderDonorMarkers(pendingDonors);
            }
          };

          map.on("load", function () {
            const searchArea = turf.circle(
              center,
              radiusKm,
              {
                steps: 64,
                units: "kilometers"
              }
            );

            map.addSource("search-area", {
              type: "geojson",
              data: searchArea
            });

            map.addLayer({
              id: "search-area-fill",
              type: "fill",
              source: "search-area",
              paint: {
                "fill-color": "#DC2626",
                "fill-opacity": 0.12
              }
            });

            map.addLayer({
              id: "search-area-outline",
              type: "line",
              source: "search-area",
              paint: {
                "line-color": "#DC2626",
                "line-width": 2,
                "line-dasharray": [3, 2]
              }
            });

            const marker =
              document.createElement("div");

            marker.className = "location-marker";

            new maplibregl.Marker({
              element: marker
            })
              .setLngLat(center)
              .setPopup(
                new maplibregl.Popup({
                  offset: 15
                }).setText("Your approximate location")
              )
              .addTo(map);

            const bounds = turf.bbox(searchArea);

            map.fitBounds(
              [
                [bounds[0], bounds[1]],
                [bounds[2], bounds[3]]
              ],
              {
                padding: 35,
                duration: 800,
                maxZoom: 13
              }
            );

            mapReady = true;

            renderDonorMarkers(pendingDonors);

            if (window.ReactNativeWebView) {
              window.ReactNativeWebView.postMessage(
                "MAP_READY"
              );
            }
          });
        </script>
      </body>
    </html>
  `;
}