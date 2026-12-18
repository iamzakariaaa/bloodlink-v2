<div align="center">
  <img src="mobile/assets/icon.png" alt="BloodLink app icon" width="100" />

  <h1>BloodLink</h1>
  <p><strong>Connecting blood donors with people who need them.</strong></p>
  <p>A mobile platform for blood requests, donor discovery and real-time donation coordination.</p>

  <p>
    <a href="#features">Features</a> ·
    <a href="#architecture">Architecture</a> ·
    <a href="#how-it-works">Workflows</a> ·
    <a href="#data-model">Data model</a> ·
    <a href="#getting-started">Getting started</a>
  </p>
</div>

---

## Overview

BloodLink brings blood requesters and volunteer donors together in one mobile application. Users can publish blood requests, discover available donors by blood group and location, offer to donate, and communicate once a donation offer is accepted.

The project is organized as a React Native mobile application and a modular Node.js backend, with PostgreSQL for persistence and PostGIS for geographic queries.

## Features

| Feature | What it does |
| :--- | :--- |
| 🩸 Blood requests | Create, browse, update and close requests with a blood group, hospital, urgency and deadline. |
| 👤 Donor profiles | Register as a donor, manage availability and optionally share an approximate location. |
| 🔎 Donor discovery | Find compatible, available donors by city or within a search radius; exact blood-group matches rank first. |
| 🤝 Donation responses | Offer to donate, accept or decline offers as a requester, or withdraw them as a donor. |
| 💬 Real-time chat | Coordinate accepted offers through private conversations, message history and read receipts. |
| 🔔 In-app notifications | Receive updates about donation responses, request status and eligible nearby requests. |
| 🗺️ Location privacy | Explore approximate donor areas on a map without displaying exact donor coordinates. |

> [!NOTE]
> BloodLink helps people coordinate donations. It is not a medical eligibility assessment or a replacement for blood-bank screening, clinical compatibility testing or emergency services.

## Architecture

### System overview

The mobile app exchanges JSON over HTTP and uses a separate authenticated Socket.IO connection for live updates. Both connections are handled by the same backend server.

```mermaid
flowchart TD
    U["Donor / requester"] --> M["React Native + Expo<br/>Mobile application"]
    M -->|"REST / JSON"| A["Express API<br/>Routes, JWT middleware, validation"]
    M <-->|"Socket.IO / WebSocket"| S["Socket server<br/>Authenticated rooms"]
    A --> B["Domain services<br/>Auth, profiles, requests, responses,<br/>donors, conversations, notifications"]
    S --> B
    B --> P["Prisma ORM + SQL queries"]
    P --> D[("PostgreSQL + PostGIS")]
    B -->|"Domain events"| E["Notification subscribers"]
    E -->|"Persist notifications"| P
    E -->|"Live notification updates"| S

    classDef client fill:#fdf2f2,stroke:#e11d48,color:#881337
    classDef service fill:#fff7ed,stroke:#ea580c,color:#7c2d12
    classDef data fill:#ecfdf5,stroke:#059669,color:#064e3b
    class U,M client
    class A,S,B,E service
    class P,D data
```

### Technology stack

| Layer | Technologies |
| :--- | :--- |
| Mobile | React Native · Expo · TypeScript · React Navigation |
| Forms and validation | React Hook Form · Zod |
| Backend | Node.js · Express · TypeScript |
| Database | PostgreSQL · PostGIS · Prisma |
| Real-time transport | Socket.IO |
| Authentication | JWT access tokens · rotating refresh tokens · Expo SecureStore |
| Testing | Node test runner · tsx · Supertest · Socket.IO client |

## How it works

### 1. From blood request to donation

```mermaid
flowchart TD
    A["Requester publishes a blood request"] --> B["Request is OPEN"]
    B --> C["Donor discovers the request"]
    C --> D{"Registered, available, compatible<br/>and not already responded?"}
    D -->|"No"| E["Offer rejected by the API"]
    D -->|"Yes"| F["Donation response: PENDING"]
    F --> G{"Requester reviews offer"}
    G -->|"Decline"| H["DECLINED"]
    G -->|"Accept"| I["ACCEPTED"]
    F -->|"Donor withdraws"| J["WITHDRAWN"]
    I --> K["Private conversation created"]
    K --> L["Coordinate donation"]
    I -->|"Donor withdraws"| J
    L --> M["Requester marks request FULFILLED"]

    classDef start fill:#fff1f2,stroke:#e11d48,color:#881337
    classDef good fill:#ecfdf5,stroke:#059669,color:#064e3b
    classDef stop fill:#f1f5f9,stroke:#64748b,color:#334155
    class A,B,F start
    class I,K,L,M good
    class E,H,J stop
```

A request can receive offers from multiple donors. Acceptance creates a conversation for that specific response; it does not automatically fulfill the overall request.

### 2. Blood request lifecycle

```mermaid
stateDiagram-v2
    [*] --> OPEN: Create
    OPEN --> FULFILLED: Owner fulfills
    OPEN --> CANCELLED: Owner cancels
    OPEN --> EXPIRED: Deadline passes
    FULFILLED --> [*]
    CANCELLED --> [*]
    EXPIRED --> [*]
```

Only open, unexpired requests can be edited or receive new offers. Expiration is reconciled during relevant API operations; actions also check the deadline directly.

### 3. Nearby donor matching

```mermaid
flowchart TD
    A["Blood group + search location + radius"] --> B["Determine compatible donor groups"]
    B --> C["Approximate search coordinates"]
    C --> D["PostGIS radius query<br/>Available donors, compatible groups,<br/>exclude current user"]
    D --> E["Rank candidates<br/>Exact match first, then distance,<br/>then deterministic ID"]
    E --> F["Binary-heap Top-K selection"]
    F --> G["Return ranked results"]
    G --> H["Distance bands and<br/>approximate map markers"]

    classDef step fill:#fff1f2,stroke:#e11d48,color:#881337
    classDef db fill:#ecfdf5,stroke:#059669,color:#064e3b
    class A,B,C,E,F step
    class D,G,H db
```

For city-based search, donors are processed in batches and exact blood-group matches are prioritized. The shared binary-heap Top-K algorithm retains only the best candidates for the requested limit.

**Nearby request alerts:** publishing an eligible geolocated request triggers a separate event-driven search for compatible, available donors who opted in to alerts, excluding the requester and existing respondents. The current targeting rules use a **10 km radius**, a **7-day location freshness limit**, and up to **100 recipients**.

### 4. Real-time messaging

```mermaid
sequenceDiagram
    actor D as Donor
    participant S as Socket.IO server
    participant DB as PostgreSQL
    actor R as Requester

    Note over D,R: An accepted donation response creates a conversation
    D->>S: conversation:join
    R->>S: conversation:join
    D->>S: message:send (clientMessageId, content)
    S->>S: Authenticate, validate, rate-limit and authorize
    S->>DB: Persist message or recover duplicate
    DB-->>S: Saved message
    S-->>D: Acknowledge saved message
    opt New message
        S-->>R: message:new (joined conversation)
        S-->>R: unread:updated
    end
    R->>S: conversation:read
    S->>DB: Persist read receipt
    S-->>D: message:read
```

REST endpoints retrieve conversation lists and paginated message history; sockets handle sending, room membership and read events. Conversations become read-only for new messages if the associated offer is no longer accepted or the request is no longer open and unexpired.

## Data model

The following simplified entity-relationship diagram is based on the actual [Prisma schema](backend/prisma/schema.prisma). It emphasizes relationships rather than listing every database field.

```mermaid
erDiagram
    USER ||--o{ SESSION : has
    USER ||--o| PROFILE : has
    USER ||--o| DONOR_PROFILE : registers
    DONOR_PROFILE ||--o| DONOR_LOCATION : shares
    USER ||--o{ BLOOD_REQUEST : publishes
    USER ||--o{ DONATION_RESPONSE : submits
    BLOOD_REQUEST ||--o{ DONATION_RESPONSE : receives
    DONATION_RESPONSE ||--o| CONVERSATION : opens
    CONVERSATION ||--o{ MESSAGE : contains
    USER ||--o{ MESSAGE : sends
    USER ||--o{ NOTIFICATION : receives
```

| Important constraint | Purpose |
| :--- | :--- |
| One donor profile per user | Donor registration remains tied to an account. |
| Unique request and donor pair | Prevents duplicate offers from the same donor. |
| One conversation per response | Keeps communication scoped to a specific offer. |
| Unique sender and client message ID | Avoids inserting duplicate messages on retries. |
| Unique user and notification deduplication key | Prevents duplicate keyed notifications. |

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

## API at a glance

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

## Security and privacy

- **Authentication:** 15-minute JWT access tokens, rotating refresh tokens with 30-day expiry, hashed refresh tokens in the database, and SecureStore on mobile.
- **Password protection:** salted scrypt password hashes and timing-safe comparisons.
- **Authorization:** protected REST routes and authenticated sockets, with request ownership and conversation membership checks.
- **Abuse controls:** API and authentication rate limits, socket message limits, Zod validation, Helmet security headers and bounded JSON payloads.
- **Location controls:** donor location sharing can be removed; shared coordinates are approximated, and search results use distance bands and approximate map markers.
- **Data integrity:** unique constraints, transactional state transitions and idempotent messaging.

These are implemented application safeguards, not a security or privacy compliance certification. Never commit real credentials or use real patient data for local testing.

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

---

<div align="center">
  <strong>BloodLink</strong><br />
  <sub>Connecting people. Supporting donations.</sub>
</div>
