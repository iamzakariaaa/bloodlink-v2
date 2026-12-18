<div align="center">
  <img src="mobile/assets/icon.png" width="76" alt="BloodLink icon" />

  <h1>BloodLink</h1>
  <p>Connecting blood donors with people who need them.</p>

  <img src="https://img.shields.io/badge/React%20Native-20232A?style=flat-square&logo=react&logoColor=61DAFB" alt="React Native" />
  <img src="https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/PostgreSQL-4169E1?style=flat-square&logo=postgresql&logoColor=white" alt="PostgreSQL" />
  <img src="https://img.shields.io/badge/Socket.IO-20232A?style=flat-square&logo=socket.io&logoColor=white" alt="Socket.IO" />

  <p><a href="#how-it-works">How it works</a> · <a href="#geolocation-and-matching">Matching engine</a> · <a href="#architecture">Architecture</a> · <a href="#data-model">Data model</a> · <a href="#api-reference">API</a> · <a href="#getting-started">Get started</a></p>
</div>

---

## Overview

BloodLink connects people who need blood with volunteer donors. Instead of relying only on phone calls or messages shared across social media, someone can publish a request, find potential donors and coordinate directly through the app.

A person can use BloodLink as a **requester**, a **donor**, or both.

| Requester | Donor |
| :--- | :--- |
| Create a blood request with the hospital, blood group, urgency and deadline. | Create a donor profile, set a blood group and indicate availability. |
| View incoming offers, accept or decline them, and coordinate through chat. | Find relevant requests, offer to donate, and communicate with requesters. |
| Mark requests fulfilled or cancel them when needed. | Optionally share an approximate location and receive nearby alerts. |

> BloodLink supports donation coordination. Medical eligibility and compatibility must still be established by healthcare professionals.

### Core features

- Blood requests with hospital, blood group, urgency and deadline.
- Donor discovery by city or radius, with opt-in approximate location sharing.
- Donation responses and private chat after acceptance.
- Real-time messages, read receipts and unread counts.
- In-app status notifications and nearby blood-request alerts.

## App preview

*Screenshots coming soon.*

<!--
Add real screenshots to docs/screenshots/ and uncomment when ready:

<p align="center">
  <img src="docs/screenshots/home.png" alt="Home" width="29%" />
  <img src="docs/screenshots/donors.png" alt="Donor discovery" width="29%" />
  <img src="docs/screenshots/chat.png" alt="Chat" width="29%" />
</p>
-->

## How it works

### 1. Requesting and offering blood

A requester enters the details of the blood needed. The request becomes visible to users, and available donors can submit an offer if their registered blood group meets the app's matching rules.

The requester reviews the offer. If accepted, BloodLink opens a private conversation so the two people can coordinate. Acceptance alone does not mean the donation has happened; the requester marks the request fulfilled when appropriate.

![Flow: requester creates a request, donor offers to donate, requester accepts or declines, accepted offers open private chat.](docs/diagrams/01-donation-flow.png)

Multiple donors may respond to the same request. A donor may also withdraw a pending or accepted offer while the request is open.

### 2. The life of a blood request

Each request starts as **open**. It can then be fulfilled by its owner, cancelled, or expire when its deadline passes. The app checks the deadline before allowing relevant actions, so users cannot submit offers to expired requests.

![An open request can transition to fulfilled, cancelled, or expired.](docs/diagrams/02-request-lifecycle.png)

### 3. Donor discovery and map

A user can look for available donors by blood group and city, or search within a chosen radius around their approximate current location. The map shows an approximate blue user location, a dashed search area and red blood-group markers.

![Illustrative map of fictional donor locations and a separately ranked A-positive donor list.](docs/diagrams/08-example-map.png)

*Fictional example — not a screenshot or real donor data.*

In this example, two exact A+ matches appear before a closer O+ match. The B+ marker may appear in the broader overview map, but it is excluded from this A+ search by the application's matching rules.

### 4. Nearby notifications

When a blood request is published with a location, BloodLink checks for available, blood-group-compatible donors nearby who have opted in to alerts. Eligible donors receive an in-app notification and can view the request.

![Nearby alert pipeline: a new geolocated request triggers eligibility checks and in-app alerts, within targeting limits.](docs/diagrams/04-nearby-alerts.png)

The server uses the hospital location as the origin, not the requester's GPS location. The current alert query uses a **10 km radius**, locations updated within **7 days**, and a maximum of **100 eligible recipients**. It excludes the requester and donors who already responded. Eligible donors are ordered by distance then user ID, unlike the interactive search's exact-match-first ranking.

Notifications are saved transactionally with a deduplication key before live Socket.IO updates are published. Users can receive updates when offers are submitted, accepted, declined or withdrawn, and when requests are fulfilled or cancelled. These are in-app notifications; SMS or operating-system push delivery is not established by the current code.

See [geographic targeting](backend/src/modules/notification/geographic-targeting.service.ts) and [geographic notifications](backend/src/modules/notification/geographic-notification.service.ts).

### 5. Real-time communication

Once an offer is accepted, both people can use a private conversation to coordinate. Messages are saved first, then delivered live to connected participants. The app also keeps unread counts and read receipts.

![Message sequence: donor sends, server saves and acknowledges, requester receives and marks as read, donor gets receipt.](docs/diagrams/05-messaging.png)

Socket.IO powers live communication, while the REST API provides conversation lists and message history. Conversations become read-only when the associated offer is no longer accepted or the request is no longer open and unexpired.

The sending client includes a client message ID (`clientMessageId`) that lets the server safely recover a saved message if delivery is retried. Only newly saved messages are broadcast, and read receipts are persisted before live updates.

## Architecture

BloodLink uses a mobile application connected to a modular backend. The mobile app is responsible for the user interface, while the backend applies the rules, validates requests, manages communication and stores information.

![System architecture: React Native mobile app, Express REST API and Socket.IO, domain services, Prisma and PostgreSQL.](docs/diagrams/06-architecture.png)

| Layer | Technology | Responsibility |
| :--- | :--- | :--- |
| Mobile | React Native · Expo | Screens, forms, navigation and location |
| Backend | Node.js · Express · TypeScript | API and business rules |
| Data | PostgreSQL · Prisma · PostGIS | Persistent storage and geographic queries |
| Mapping | MapLibre GL · Turf.js · OpenFreeMap | Map tiles, donor markers and visible radius |
| Real time | Socket.IO | Live chat, read receipts and notifications |

The backend is organized into modules dedicated to authentication, profiles, requests, donation responses, donors, conversations and notifications. Domain events connect the business services to notification processing; the same HTTP server hosts REST and Socket.IO.



## Geolocation and matching

BloodLink combines location permission, privacy-aware geographic data, database filtering and an efficient ranking algorithm. Here is what happens under the hood.

### From location permission to the map

![Donor discovery pipeline: search criteria, filters, candidate ranking and top results.](docs/diagrams/03-donor-matching.png)

1. The user taps **Show my location** or starts a nearby search. Expo Location requests foreground permission, checks location services and reads the current position using balanced accuracy.
2. Latitude and longitude are rounded to two decimal places on the device. The user selects a radius.
3. The mobile app calls the authenticated nearby donor endpoint with the location, blood group, radius and limit.
4. The backend selects and ranks candidates, returning a list and approximate map markers.
5. MapLibre GL draws the map inside a React Native WebView with OpenFreeMap tiles. Turf.js creates the visible search circle using 64 steps.

The **overview map** requests `AB_POSITIVE` under the app's red-cell matching rules so that all registered compatible blood groups can be considered. It requests at most 50 results (subject to filters and ranking, including exact AB+ priority). The **Find nearby donors** screen allows a specific blood group and a result limit of 10, 20 or 50 (default 20). The default radius is 10 km, and the available radius choices are 5, 10, 20, 50 and 100 km. Map radius changes refresh the marker query; the nearby screen can inherit the selected map radius.

A blue dot represents the user's approximate location, a dashed red circle the chosen radius, and red pins display blood-group labels. Identical marker coordinates and blood-group labels are deduplicated in the map renderer, so a pin is not necessarily one donor.

Sources: [MapScreen](mobile/src/screens/map/MapScreen.tsx) · [NearbyDonorsScreen](mobile/src/screens/donors/NearbyDonorsScreen.tsx) · [Map HTML](mobile/src/utils/mapHtml.ts) · [Location utility](mobile/src/utils/location.ts).

### Privacy before persistence

![A sample location is rounded to two decimals on the mobile application and server before approximate storage.](docs/diagrams/09-location-privacy.png)

Donors explicitly enable location sharing. The server validates the latitude/longitude bounds, applies rounding again, and stores an approximate point as PostGIS `geography(Point, 4326)`. For example, `34.0378, -5.0678` becomes `34.04, -5.07`.

A hundredth of a degree of latitude is about 1.11 km; longitude spacing varies with latitude. This grid rounding is intentional, but it is not a guarantee of anonymity or a fixed-radius random displacement. The current implementation supports updating or deleting a shared donor location and does not use continuous background tracking for this feature.

The API strips precise distances and coordinates from the donor-list objects. Instead, it returns distance bands:

| Returned band | Numeric interval |
| :--- | :--- |
| Under 2 km | 0–less than 2 km |
| 2–5 km | 2–less than 5 km |
| 5–10 km | 5–less than 10 km |
| 10–20 km | 10–less than 20 km |
| 20–50 km | 20–less than 50 km |
| 50+ km | 50 km or more |

A separate `mapMarkers` array includes only the blood group and rounded latitude/longitude. The list includes donor profile ID, blood group, city, match type and distance band, not exact distance or donor contact details.

Sources: [Backend location utilities](backend/src/utils/location.ts) · [Donor location service](backend/src/modules/donor/donor-location.service.ts) · [Location tests](backend/src/utils/location.test.ts).

### Spatial filtering with PostGIS

The server uses the **rounded search origin** and the approximate location stored for each donor. The location point uses longitude first and latitude second in `ST_MakePoint`; SRID 4326 identifies the WGS84 coordinate reference system.

The backend uses a blood-group compatibility lookup, then the nearby query joins donor profiles, their shared locations and personal profiles. A candidate is retained only if the donor is available, has a location and profile, is not the current user, has a blood group accepted by the app's matching rules, and is within the requested radius.

```sql
-- Simplified illustration of the geographic operations
ST_SetSRID(ST_MakePoint(longitude, latitude), 4326)::geography

ST_DWithin(donor_location, search_origin, radius_km * 1000)
ST_Distance(donor_location, search_origin)
```

`ST_DWithin` asks whether a geographic point lies inside the search radius. `ST_Distance` supplies a distance in meters for the ranking step. These are geographic distances, not driving distances or estimated travel times.

The endpoint accepts radii from 1 to 100 km and limits from 1 to 50, with defaults of 10 km and 20 results. The explicit city-based search instead uses case-insensitive city filtering and batches of 200 records; it does not rank by geographic distance.

Source: [Nearby search service](backend/src/modules/donor/donor-nearby.service.ts) · [City search service](backend/src/modules/donor/donor.service.ts) · [Query validation](backend/src/modules/donor/donor.schema.ts).

### Haversine: understanding geographic distance

![The Haversine utility measures distances on a spherical Earth; a 0.01-degree latitude difference gives about 1.112 km.](docs/diagrams/10-haversine.png)

Unlike a simple Euclidean calculation on raw latitude and longitude, the Haversine formula accounts for the curvature of a spherical Earth. It estimates the shortest arc between two points.

Let φ be latitude and λ longitude, expressed in radians. With Earth radius R = 6,371 km:

```text
a = sin²(Δφ / 2) + cos(φ₁) × cos(φ₂) × sin²(Δλ / 2)
c = 2 × atan2(√a, √(1 − a))
distance = R × c
```

The implementation converts degrees to radians, validates coordinate ranges and clamps the intermediate value a into [0, 1] to avoid floating-point problems, including near-antipodal locations. Its unit tests cover identical points, typical short distances, opposite points on Earth, the international date line and invalid coordinates.

**Important implementation distinction:** The custom `haversineDistance` function exists and is unit-tested, but the current application’s nearby search and geographic alert queries use PostGIS geography functions for distance. The `isValidCoordinates` export from the Haversine module is used in the backend's live coordinate approximation path.

Sources: [Haversine implementation](backend/src/algorithms/haversine.ts) · [Haversine unit tests](backend/src/algorithms/haversine.test.ts).

### Ranking with a binary heap and Top-K

BloodLink prioritizes the quality of the blood-group match before distance. The ranking comparator applies these rules in order:

1. Exact blood-group match before other compatible groups.
2. Shorter computed geographic distance within the same match class.
3. Stable donor profile ID to resolve ties.

The following example uses a smaller K = 2 just to make the algorithm easy to see. It corresponds to the same fictional donors illustrated on the map.

![Top-K example demonstrating that an otherwise compatible, closer candidate does not replace the worst retained exact match.](docs/diagrams/11-top-k-heap.png)

As candidates arrive, the binary heap stores up to K of the best eligible donors. Its ranking comparator is reversed so the worst retained candidate is at the root. If a new candidate beats the root, it replaces the root; otherwise it is discarded. After all candidates have been considered, the retained entries are sorted for display.

For N eligible candidates and result limit K, the heap-selection step uses O(N log(K + 1)) worst-case time (usually written O(N log K) for K > 1), followed by O(K log K) final sorting, and O(K) heap storage. This compares favorably with fully sorting all N candidates when K is small.

That memory bound describes the heap only: the current nearby SQL query materializes all matching candidate rows in an array before ranking. The city-based endpoint processes candidates in 200-record batches.

Sources: [Top-K](backend/src/algorithms/top-k.ts) · [Binary heap](backend/src/algorithms/binary-heap.ts) · [Donor ranking](backend/src/modules/donor/donor.ranking.ts) · [Top-K tests](backend/src/algorithms/top-k.test.ts).

## Data model

A user can publish multiple requests and submit multiple offers. Each accepted donation offer can have one conversation with multiple messages.

![Simplified relationship diagram showing users, donor profiles, blood requests, donation responses, conversations and messages.](docs/diagrams/07-data-model.png)

This diagram focuses on the main relationships. The complete [Prisma schema](backend/prisma/schema.prisma) also contains:

| Entity | Stores |
| :--- | :--- |
| User, Session, Profile | Account identity, refresh-token sessions, contact details and city |
| DonorProfile, DonorLocation | Blood group, availability, alert preferences and approximate geographic point |
| BloodRequest, DonationResponse | Request details, offer status, urgency and deadlines |
| Conversation, Message | Conversation membership via the donation response, messages and read state |
| Notification | Recipient, notification type, read state and deduplication key |

Unique constraints prevent multiple offers by the same donor for the same request, duplicate conversations for the same response, duplicate keyed messages and duplicate keyed notifications.

For developers who want to modify the diagrams, [editable Mermaid references](docs/diagrams.md) are also included.

## Security and privacy

- **Accounts:** Passwords are salted and hashed with scrypt. Access tokens expire after 15 minutes; refresh tokens rotate, have a 30-day expiry and are stored hashed in the database. The mobile app uses Expo SecureStore for refresh tokens.
- **Authorization:** Protected REST endpoints and authenticated sockets verify ownership, active sessions and conversation membership.
- **Abuse prevention:** Helmet headers, Zod input validation, HTTP and socket rate limits, and bounded JSON payloads.
- **Data integrity:** Serializable transactions where required, duplicate-prevention constraints, and message idempotency.
- **Location control:** Donors opt into sharing, may update or remove their location, and nearby search exposes distance bands and approximate pins rather than exact GPS coordinates.

These protections describe implemented features, not a security audit or regulatory compliance certification. Use synthetic data in local development.

## API reference

Base URL: `http://localhost:3000/api`. Protected routes require an `Authorization: Bearer <access_token>` header.

| Capability | Example endpoints |
| :--- | :--- |
| Health | `GET /health` |
| Auth | `POST /auth/register`, `POST /auth/login`, `POST /auth/refresh`, `POST /auth/logout` |
| Profiles | `GET /profile/me`, `PUT /profile/me`, `PUT /profile/donor`, `PATCH /profile/donor/availability` |
| Requests | `GET /requests`, `POST /requests`, `GET /requests/mine`, `PATCH /requests/:id/status` |
| Donor search | `GET /donors/search`, `GET /donors/nearby`, `PUT /donors/location` |
| Donation offers | `POST /responses`, `GET /responses/mine`, `GET /responses/request/:requestId`, `PATCH /responses/:id/status` |
| Conversations | `GET /conversations`, `GET /conversations/:id/messages`, `GET /conversations/unread-count` |
| Notifications | `GET /notifications`, `PATCH /notifications/:id/read`, `PATCH /notifications/read-all`, `GET /notifications/preferences` |

For the complete route definitions and validation schemas, see [backend/src/modules](backend/src/modules).

## Project structure

```text
bloodlink-v2/
├── backend/
│   ├── prisma/                   # Database schema and migrations
│   ├── src/
│   │   ├── algorithms/           # Binary heap, Top-K and Haversine
│   │   ├── config/               # Prisma database connection
│   │   ├── events/               # Domain events and subscribers
│   │   ├── middleware/           # Authentication and error handling
│   │   ├── modules/              # Domain controllers, services and routes
│   │   ├── socket/               # Live messaging and room events
│   │   ├── utils/                # Shared backend helpers
│   │   ├── app.ts                # Express application
│   │   └── server.ts             # HTTP and Socket.IO startup
│   └── tests/                    # Integration tests and DB helpers
└── mobile/
    ├── assets/                  # Branding and onboarding images
    ├── src/
    │   ├── api/                  # Typed API clients
    │   ├── components/           # Reusable UI
    │   ├── context/              # Auth, messaging and notifications
    │   ├── navigation/           # React Navigation
    │   ├── screens/              # Feature screens
    │   ├── services/             # Sockets and token storage
    │   └── theme/                # Visual styling
    └── App.tsx                   # Application entry component
```

## Getting started

### Prerequisites

- Node.js and npm (use a modern release compatible with the repository's Expo and Prisma versions; Node.js 24 LTS is a suggested starting point).
- PostgreSQL with the **PostGIS extension available**.
- An Android/iOS emulator or a physical device compatible with the project's Expo SDK.

### 1. Clone

```bash
git clone https://github.com/iamzakariaaa/bloodlink-v2.git
cd bloodlink-v2
```

### 2. Start the backend

Create an empty PostgreSQL database named `bloodlink` and a database user with access to it. Install PostGIS on the PostgreSQL server. Enable the extension in that database as an appropriately privileged PostgreSQL administrator if the application's migration user cannot create extensions.

```sql
CREATE EXTENSION IF NOT EXISTS postgis;
```

From the repository root:

```bash
cd backend
npm ci
cp .env.example .env
```

Edit `backend/.env`:

```dotenv
PORT=3000
DATABASE_URL="postgresql://USERNAME:PASSWORD@localhost:5432/bloodlink"
JWT_SECRET="REPLACE_WITH_A_SECRET_AT_LEAST_64_CHARACTERS_LONG"
```

Generate a random secret locally and paste the result into `JWT_SECRET`:

```bash
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

Generate the Prisma client, apply the existing migrations and start the API:

```bash
npx prisma generate --config prisma7.config.ts
npx prisma migrate deploy --config prisma7.config.ts
npm run dev
```

Verify the backend:

```bash
curl http://localhost:3000/api/health
```

Expected response:

```json
{"status":"ok","message":"BloodLink API is running"}
```

### 3. Start the mobile app

In a separate terminal, from the repository root:

```bash
cd mobile
npm ci
```

Create `mobile/.env` with a URL accessible from your device:

```dotenv
EXPO_PUBLIC_API_URL=http://192.168.1.100:3000/api
```

Replace the example IP with your backend machine's LAN IP. Keep the `/api` suffix. On the standard Android emulator, use `http://10.0.2.2:3000/api`; an iOS simulator on the backend Mac can use `http://localhost:3000/api`.

```bash
npm start
```

Open an emulator/simulator or a compatible Expo client. If using a physical device, make sure it can reach the backend host and port. Use HTTPS for production deployments.

## Testing and development

Run backend checks from `backend/`:

```bash
npm run typecheck
npm run typecheck:test
npm run test:unit
```

Integration tests exercise authentication, authorization, requests, donation response concurrency, geographic matching, notifications and Socket.IO messaging. They require a **dedicated local database**, not the development or production database.

Create a PostgreSQL database named `bloodlink_test` and a user named `bloodlink_test_user` with the necessary privileges, and enable PostGIS in the test database as above. Create `backend/.env.test`:

```dotenv
NODE_ENV=test
DATABASE_URL="postgresql://bloodlink_test_user:PASSWORD@localhost:5432/bloodlink_test"
JWT_SECRET="REPLACE_WITH_A_SEPARATE_RANDOM_SECRET_AT_LEAST_64_CHARACTERS_LONG"
```

Replace the placeholders, then run:

```bash
npm run test:db:migrate
npm run test:integration
```

> [!WARNING]
> Integration tests reset user data in the test database. The test helpers intentionally verify the database name and username before cleanup.

Build the backend with `npm run build` and start the compiled server with `npm start`. In `mobile/`, run `npm run typecheck` to check mobile TypeScript.

### Engineering verification

The repository includes unit tests for coordinate rounding, geographic distance bands, the Haversine formula, heap ordering and Top-K agreement with full sorting. Integration tests cover geographic eligibility, radius filtering, notification delivery, authorization and privacy of results.

See [nearby donor tests](backend/tests/integration/donor-nearby.test.ts), [Haversine tests](backend/src/algorithms/haversine.test.ts) and [Top-K tests](backend/src/algorithms/top-k.test.ts).

<details>
<summary>Scaling considerations</summary>

The donor-location migrations originally create a GiST spatial index and a later migration drops it. PostGIS geography operations are implemented, but do not assume an index is available in a deployed environment. Verify active indexes and query plans before scaling geographic queries. The nearby SQL query currently materializes matching rows before the bounded heap ranks them.

</details>

---

<div align="center">
  <strong>BloodLink</strong><br />
  <sub>Connecting people. Supporting donations.</sub>
</div>
