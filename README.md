<div align="center">
  <img src="mobile/assets/icon.png" width="76" alt="BloodLink icon" />

  <h1>BloodLink</h1>
  <p>Connecting blood donors with people who need them.</p>

  <img src="https://img.shields.io/badge/React%20Native-20232A?style=flat-square&logo=react&logoColor=61DAFB" alt="React Native" />
  <img src="https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/PostgreSQL-4169E1?style=flat-square&logo=postgresql&logoColor=white" alt="PostgreSQL" />
  <img src="https://img.shields.io/badge/Socket.IO-20232A?style=flat-square&logo=socket.io&logoColor=white" alt="Socket.IO" />

  <p><a href="#features">Features</a> · <a href="#architecture">Architecture</a> · <a href="#how-it-works">How it works</a> · <a href="#getting-started">Getting started</a></p>
</div>

---

## Overview

BloodLink is a mobile application that connects people requesting blood with available volunteer donors. It combines geographic donor discovery, donation requests and real-time communication in one place.

## Features

- **Blood requests** — Publish requests with blood group, hospital, urgency and deadline.
- **Donor discovery** — Find compatible, available donors by city or distance without exposing exact donor coordinates.
- **Donation offers** — Respond to requests and accept, decline or withdraw offers.
- **Real-time chat** — Coordinate accepted offers through private conversations and read receipts.
- **Notifications** — Receive request updates and opt-in alerts about eligible nearby requests.
- **Account security** — JWT authentication, rotating refresh tokens and protected endpoints.

## App preview

*Screenshots coming soon.*

<!--
Replace the line above with real screenshots once available:
<p align="center">
  <img src="docs/screenshots/home.png" alt="Home" width="29%" />
  <img src="docs/screenshots/donors.png" alt="Donor discovery" width="29%" />
  <img src="docs/screenshots/chat.png" alt="Chat" width="29%" />
</p>
-->

## Architecture

```mermaid
flowchart TD
    Mobile["Mobile app · React Native / Expo"]
    API["Express REST API"]
    Socket["Socket.IO"]
    Services["Domain services"]
    DB[("PostgreSQL · PostGIS")]

    Mobile -->|HTTP| API
    Mobile <-->|Live events| Socket
    API --> Services
    Socket --> Services
    Services -->|Prisma / SQL| DB
    Services -.->|Notification events| Socket

    classDef main fill:#fff1f3,stroke:#be3455,color:#751e35
    class Mobile,Services main
```

The mobile app uses REST for authentication, requests and donor discovery, and Socket.IO for live messaging and notification updates. Business logic lives in modular backend services.

| Layer | Technology |
| --- | --- |
| Mobile | Expo · React Native · React Navigation |
| Backend | Node.js · Express · TypeScript · Zod |
| Data | Prisma · PostgreSQL · PostGIS |
| Real time | Socket.IO |

## How it works

### Donation workflow

```mermaid
flowchart TD
    A([Publish request]) --> B[Donor submits an offer]
    B --> C{Requester accepts?}
    C -->|Yes| D[Open private conversation]
    C -->|Declines| E([Offer declined])
    D --> F[Coordinate donation]
    F --> G([Requester marks fulfilled])

    classDef accent fill:#e9f6ef,stroke:#4e9b77,color:#174e34
    class D,G accent
```

A request can receive multiple offers. Donors can withdraw their offers, and the requester can cancel or fulfill an open request. Overdue requests expire.

### Donor matching

```mermaid
flowchart TD
    A["Blood group + location + radius"]
    B["Filter compatible, available donors"]
    C["Rank: exact match, then distance, then ID"]
    D["Return Top-K results"]

    A --> B --> C --> D
    classDef accent fill:#fff1f3,stroke:#be3455,color:#751e35
    class D accent
```

Nearby search uses **PostGIS** geographic queries and a **binary-heap Top-K algorithm**. Map markers and distance bands are approximate for privacy. Opt-in nearby alerts use a separate distance-based search.

### Data model

```mermaid
erDiagram
    USER ||--o| DONOR_PROFILE : has
    USER ||--o{ BLOOD_REQUEST : creates
    USER ||--o{ DONATION_RESPONSE : submits
    BLOOD_REQUEST ||--o{ DONATION_RESPONSE : receives
    DONATION_RESPONSE ||--o| CONVERSATION : opens
    CONVERSATION ||--o{ MESSAGE : contains
```

Simplified core relationships. See the full [Prisma schema](backend/prisma/schema.prisma) for sessions, profiles, locations, notifications and constraints.

## Getting started

**Requirements:** Node.js and npm, PostgreSQL with PostGIS, and an Expo-compatible mobile device or emulator.

### Backend

```bash
git clone https://github.com/iamzakariaaa/bloodlink-v2.git
cd bloodlink-v2/backend
npm ci
cp .env.example .env
```

Create an empty PostgreSQL database named `bloodlink`. Ensure PostGIS is available and enabled by a privileged database administrator if necessary. Set the following in `backend/.env`:

```dotenv
PORT=3000
DATABASE_URL="postgresql://USERNAME:PASSWORD@localhost:5432/bloodlink"
JWT_SECRET="YOUR_RANDOM_SECRET_AT_LEAST_64_CHARACTERS_LONG"
```

Generate a secure random secret with `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"`, then:

```bash
npx prisma generate --config prisma7.config.ts
npx prisma migrate deploy --config prisma7.config.ts
npm run dev
```

Health check: `http://localhost:3000/api/health`

### Mobile

Open a separate terminal in `bloodlink-v2/mobile`:

```bash
npm ci
```

Create `mobile/.env`:

```dotenv
EXPO_PUBLIC_API_URL=http://YOUR_BACKEND_IP:3000/api
```

Use your backend machine's reachable LAN IP, or `10.0.2.2` on the standard Android emulator.

```bash
npm start
```

## Project structure

```text
bloodlink-v2/
├── backend/
│   ├── prisma/        # Schema and migrations
│   ├── src/modules/   # Domain logic and API routes
│   ├── src/algorithms/# Donor matching
│   ├── src/events/    # Domain events and notifications
│   └── src/socket/    # Live messaging
└── mobile/
    └── src/
        ├── screens/   # Mobile screens
        ├── api/       # API clients
        ├── context/   # Application state
        └── services/  # Socket and token storage
```

## Development

From `backend/`, run `npm run typecheck` and `npm run test:unit`. Integration tests require the separate local `bloodlink_test` database and `backend/.env.test`; see [test environment requirements](backend/tests/helpers/test-env.ts).

From `mobile/`, run `npm run typecheck`.

---

<sub>BloodLink supports donation coordination, not medical eligibility assessment or clinical compatibility testing.</sub>
