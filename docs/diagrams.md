# BloodLink · Diagram source

Editable Mermaid references for the custom illustrations used in the main README.

## System architecture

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

## Donation workflow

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

## Request lifecycle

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

## Nearby donor matching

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

## Real-time messaging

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

## Data model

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


## Nearby blood request alerts

```mermaid
flowchart LR
    A["New geolocated blood request"] --> B["Check availability, group, opt-in, distance and freshness"]
    B --> C["Up to 100 eligible donors"]
    C --> D["Persist in-app notifications"]
    D --> E["Live Socket.IO update"]
```

## Location privacy

```mermaid
flowchart LR
    A["Foreground device location"] --> B["Round to two decimals"]
    B --> C["Validate and round on server"]
    C --> D["Store approximate geographic point"]
    D --> E["Approximate map pins + distance bands"]
```

## Nearby search ranking

```mermaid
flowchart TD
    A["Eligible candidate"] --> B{"Heap size below K?"}
    B -->|Yes| C["Insert candidate"]
    B -->|No| D{"Better than worst retained candidate?"}
    D -->|Yes| E["Replace heap root"]
    D -->|No| F["Discard candidate"]
    C --> G["Continue through candidates"]
    E --> G
    F --> G
    G --> H["Sort retained K for display"]
```
