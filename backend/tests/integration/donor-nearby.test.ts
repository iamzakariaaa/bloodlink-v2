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
  connectTestDatabase,
  resetTestDatabase,
  disconnectTestDatabase,
} from "../helpers/test-database.js";

import {
  registerTestUser,
  registerTestDonor,
  registerLocatedDonor,
  authHeader,
} from "../helpers/fixtures.js";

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

const origin = {
  latitude: 34.03,
  longitude: -5,
};

function searchNearby(
  accessToken: string,
  overrides: Partial<Record<string, string | number>> = {}
) {
  return request(app)
    .get("/api/donors/nearby")
    .query({
      ...origin,
      bloodGroup: "A_POSITIVE",
      radiusKm: 10,
      limit: 20,
      ...overrides,
    })
    .set(
      "Authorization",
      authHeader(accessToken)
    );
}

test("returns only geographically eligible donors", async () => {
  const viewer = await registerTestUser();

  const exact = await registerLocatedDonor(
    {
      bloodGroup: "A_POSITIVE",
    },
    {
      latitude: 34.04,
      longitude: -5,
    }
  );

  const compatible = await registerLocatedDonor(
    {
      bloodGroup: "O_NEGATIVE",
    },
    {
      latitude: 34.06,
      longitude: -5,
    },
    {
      phone: "+212600000002",
    }
  );

  // Outside the search radius.
  await registerLocatedDonor(
    {
      bloodGroup: "A_POSITIVE",
    },
    {
      latitude: 34.30,
      longitude: -5,
    },
    {
      phone: "+212600000003",
    }
  );

  // Incompatible blood group.
  await registerLocatedDonor(
    {
      bloodGroup: "B_POSITIVE",
    },
    origin,
    {
      phone: "+212600000004",
    }
  );

  // Unavailable donor.
  await registerLocatedDonor(
    {
      bloodGroup: "A_POSITIVE",
      isAvailable: false,
    },
    origin,
    {
      phone: "+212600000005",
    }
  );

  // Donor without a shared location.
  await registerTestDonor(
    {
      bloodGroup: "A_POSITIVE",
    },
    {
      phone: "+212600000006",
    }
  );

  const response = await searchNearby(
    viewer.session.accessToken
  );

  assert.equal(response.status, 200);

  const data = response.body.data;

  assert.equal(data.donors.length, 2);

  const ids = data.donors.map(
    (donor: { id: string }) => donor.id
  );

  assert.deepEqual(
    new Set(ids),
    new Set([
      exact.donorProfile.id,
      compatible.donorProfile.id,
    ])
  );

  assert.ok(
    data.mapMarkers.length > 0
  );
});

test("ranks closer donors first when blood match types are equal", async () => {
  const viewer = await registerTestUser();

  const farther = await registerLocatedDonor(
    {
      bloodGroup: "A_POSITIVE",
    },
    {
      latitude: 34.07,
      longitude: -5,
    }
  );

  const closer = await registerLocatedDonor(
    {
      bloodGroup: "A_POSITIVE",
    },
    {
      latitude: 34.04,
      longitude: -5,
    },
    {
      phone: "+212600000002",
    }
  );

  const response = await searchNearby(
    viewer.session.accessToken
  );

  assert.equal(response.status, 200);

  assert.deepEqual(
    response.body.data.donors.map(
      (donor: { id: string }) => donor.id
    ),
    [
      closer.donorProfile.id,
      farther.donorProfile.id,
    ]
  );

  assert.equal(
    response.body.data.donors[0].distanceBand,
    "UNDER_2_KM"
  );

  assert.equal(
    response.body.data.donors[1].distanceBand,
    "2_TO_5_KM"
  );
});

test("respects the geographic search radius", async () => {
  const viewer = await registerTestUser();

  await registerLocatedDonor(
    {},
    {
      latitude: 34.07,
      longitude: -5,
    }
  );

  const smallRadius = await searchNearby(
    viewer.session.accessToken,
    {
      radiusKm: 2,
    }
  );

  const largeRadius = await searchNearby(
    viewer.session.accessToken,
    {
      radiusKm: 10,
    }
  );

  assert.equal(smallRadius.status, 200);
  assert.equal(largeRadius.status, 200);

  assert.equal(
    smallRadius.body.data.donors.length,
    0
  );

  assert.equal(
    largeRadius.body.data.donors.length,
    1
  );
});

test("excludes the authenticated user's own location", async () => {
  const viewer = await registerLocatedDonor(
    {},
    origin
  );

  const response = await searchNearby(
    viewer.session.accessToken
  );

  assert.equal(response.status, 200);

  assert.deepEqual(
    response.body.data.donors,
    []
  );
});

test("returns approximate markers without exposing exact donor distances", async () => {
  const viewer = await registerTestUser();

  await registerLocatedDonor(
    {},
    {
      latitude: 34.0432,
      longitude: -5.0067,
    }
  );

  const response = await searchNearby(
    viewer.session.accessToken
  );

  assert.equal(response.status, 200);

  const data = response.body.data;

  assert.equal(data.donors.length, 1);
  assert.equal(data.mapMarkers.length, 1);

  const donor = data.donors[0];
  const marker = data.mapMarkers[0];

  assert.ok("distanceBand" in donor);

  for (const field of [
    "distanceMeters",
    "latitude",
    "longitude",
    "mapLatitude",
    "mapLongitude",
    "phone",
    "email",
  ]) {
    assert.ok(
      !(field in donor),
      `Unexpected donor field: ${field}`
    );
  }

  assert.equal(marker.latitude, 34.04);
  assert.equal(marker.longitude, -5.01);
});

test("rejects invalid nearby search parameters", async () => {
  const viewer = await registerTestUser();

  for (const overrides of [
    { latitude: 91 },
    { longitude: -181 },
    { latitude: "" },
    { radiusKm: 0 },
    { radiusKm: 101 },
    { limit: 51 },
    { bloodGroup: "INVALID" },
  ]) {
    const response = await searchNearby(
      viewer.session.accessToken,
      overrides
    );

    assert.equal(response.status, 400);
  }
});

test("rejects unauthenticated nearby searches", async () => {
  const response = await request(app)
    .get("/api/donors/nearby")
    .query({
      ...origin,
      bloodGroup: "A_POSITIVE",
    });

  assert.equal(response.status, 401);
});