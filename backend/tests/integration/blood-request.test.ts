import "../helpers/test-env.js";

import {
  test,
  before,
  beforeEach,
  after,
} from "node:test";

import assert from "node:assert/strict";
import request from "supertest";

import app from "../../src/app.js";

import {
  prisma,
  connectTestDatabase,
  resetTestDatabase,
  disconnectTestDatabase,
} from "../helpers/test-database.js";

import {
  registerTestUser,
  registerUserWithProfile,
  createBloodRequestInput,
  createTestBloodRequest,
  authHeader,
} from "../helpers/fixtures.js";

// DATABASE LIFECYCLE

before(async () => {
  await connectTestDatabase();
});

beforeEach(async () => {
  await resetTestDatabase();
});

after(async () => {
  try {
    await resetTestDatabase();
  } finally {
    await disconnectTestDatabase();
  }
});

// CREATION

test("creates and persists a blood request", async () => {
  const { session } =
    await registerUserWithProfile();

  const input = createBloodRequestInput();

  const response = await request(app)
    .post("/api/requests")
    .set(
      "Authorization",
      authHeader(session.accessToken)
    )
    .send(input);

  assert.equal(response.status, 201);
  assert.equal(response.body.success, true);

  const data = response.body.data;

  assert.equal(data.userId, session.user.id);
  assert.equal(data.status, "OPEN");
  assert.equal(data.bloodGroup, input.bloodGroup);

  const stored =
    await prisma.bloodRequest.findUniqueOrThrow({
      where: {
        id: data.id,
      },
    });

  assert.equal(stored.userId, session.user.id);
  assert.equal(stored.patientName, input.patientName);
  assert.equal(stored.bloodGroup, input.bloodGroup);
  assert.equal(stored.unitsNeeded, input.unitsNeeded);
  assert.equal(stored.hospital, input.hospital);
  assert.equal(stored.city, input.city);
  assert.equal(stored.urgency, input.urgency);
  assert.equal(stored.status, "OPEN");

  assert.equal(
    stored.neededBy.toISOString(),
    input.neededBy
  );

  assert.equal(stored.latitude, null);
  assert.equal(stored.longitude, null);

  assert.equal(
    await prisma.bloodRequest.count(),
    1
  );

  assert.ok(!("passwordHash" in data.user));
  assert.ok(!("email" in data.user));
});

test("requires a personal profile before creating a request", async () => {
  const { session } =
    await registerTestUser();

  const response = await request(app)
    .post("/api/requests")
    .set(
      "Authorization",
      authHeader(session.accessToken)
    )
    .send(createBloodRequestInput());

  assert.equal(response.status, 400);

  assert.equal(
    await prisma.bloodRequest.count(),
    0
  );
});

test("creates a geolocated blood request", async () => {
  const { session } =
    await registerUserWithProfile();

  const bloodRequest =
    await createTestBloodRequest(
      session.accessToken,
      {
        latitude: 34.0331,
        longitude: -5.0003,
      }
    );

  const stored =
    await prisma.bloodRequest.findUniqueOrThrow({
      where: {
        id: bloodRequest.id,
      },
    });

  assert.equal(stored.latitude, 34.0331);
  assert.equal(stored.longitude, -5.0003);
});

// INPUT VALIDATION

const invalidCases = [
  {
    name: "invalid blood group",
    fields: {
      bloodGroup: "INVALID",
    },
  },
  {
    name: "zero units",
    fields: {
      unitsNeeded: 0,
    },
  },
  {
    name: "too many units",
    fields: {
      unitsNeeded: 21,
    },
  },
  {
    name: "fractional units",
    fields: {
      unitsNeeded: 1.5,
    },
  },
  {
    name: "invalid patient name",
    fields: {
      patientName: "",
    },
  },
  {
    name: "invalid urgency",
    fields: {
      urgency: "INVALID",
    },
  },
  {
    name: "past deadline",
    fields: {
      neededBy: "2020-01-01T00:00:00.000Z",
    },
  },
  {
    name: "invalid date format",
    fields: {
      neededBy: "invalid-date",
    },
  },
  {
    name: "latitude without longitude",
    fields: {
      latitude: 34.03,
    },
  },
  {
    name: "longitude without latitude",
    fields: {
      longitude: -5,
    },
  },
  {
    name: "out-of-range coordinates",
    fields: {
      latitude: 91,
      longitude: -5,
    },
  },
];

for (const { name, fields } of invalidCases) {
  test(`rejects blood requests with ${name}`, async () => {
    const { session } =
      await registerUserWithProfile();

    const response = await request(app)
      .post("/api/requests")
      .set(
        "Authorization",
        authHeader(session.accessToken)
      )
      .send({
        ...createBloodRequestInput(),
        ...fields,
      });

    assert.equal(response.status, 400);
    assert.equal(response.body.success, false);

    assert.equal(
      await prisma.bloodRequest.count(),
      0
    );
  });
}

// AUTHENTICATION

test("rejects unauthenticated blood request creation", async () => {
  const response = await request(app)
    .post("/api/requests")
    .send(createBloodRequestInput());

  assert.equal(response.status, 401);

  assert.equal(
    await prisma.bloodRequest.count(),
    0
  );
});