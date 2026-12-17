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
  registerTestDonor,
  registerLocatedDonor,
  shareTestLocation,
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

interface StoredLocation {
  latitude: number;
  longitude: number;
  srid: number;
}

async function getStoredLocations(
  donorProfileId: string
) {
  return prisma.$queryRaw<StoredLocation[]>`
    SELECT
      ST_Y(location::geometry) AS latitude,
      ST_X(location::geometry) AS longitude,
      ST_SRID(location::geometry) AS srid
    FROM donor_locations
    WHERE "donorProfileId" = ${donorProfileId}::uuid
  `;
}

test("stores approximate coordinates in PostGIS", async () => {
  const donor = await registerLocatedDonor(
    {},
    {
      latitude: 34.0331,
      longitude: -5.0067,
    }
  );

  assert.equal(donor.location.latitude, 34.03);
  assert.equal(donor.location.longitude, -5.01);

  const locations = await getStoredLocations(
    donor.donorProfile.id
  );

  assert.equal(locations.length, 1);

  assert.equal(locations[0]!.latitude, 34.03);
  assert.equal(locations[0]!.longitude, -5.01);
  assert.equal(locations[0]!.srid, 4326);
});

test("updates an existing location without creating duplicates", async () => {
  const donor = await registerLocatedDonor();

  await shareTestLocation(
    donor.session.accessToken,
    {
      latitude: 33.5731,
      longitude: -7.5898,
    }
  );

  const locations = await getStoredLocations(
    donor.donorProfile.id
  );

  assert.equal(locations.length, 1);

  assert.equal(locations[0]!.latitude, 33.57);
  assert.equal(locations[0]!.longitude, -7.59);
});

test("retrieves the donor's own stored location", async () => {
  const donor = await registerLocatedDonor();

  const response = await request(app)
    .get("/api/donors/location")
    .set(
      "Authorization",
      authHeader(donor.session.accessToken)
    );

  assert.equal(response.status, 200);

  const data = response.body.data;

  assert.equal(
    data.donorProfileId,
    donor.donorProfile.id
  );

  assert.equal(data.latitude, 34.03);
  assert.equal(data.longitude, -5);
  assert.ok(data.createdAt);
  assert.ok(data.updatedAt);
});

test("returns null when a donor has not shared a location", async () => {
  const donor = await registerTestDonor();

  const response = await request(app)
    .get("/api/donors/location")
    .set(
      "Authorization",
      authHeader(donor.session.accessToken)
    );

  assert.equal(response.status, 200);
  assert.equal(response.body.data, null);
});

test("requires a donor profile to manage locations", async () => {
  const { session } = await registerTestUser();

  const authorization =
    authHeader(session.accessToken);

  const responses = await Promise.all([
    request(app)
      .put("/api/donors/location")
      .set("Authorization", authorization)
      .send({
        latitude: 34.03,
        longitude: -5,
      }),

    request(app)
      .get("/api/donors/location")
      .set("Authorization", authorization),

    request(app)
      .delete("/api/donors/location")
      .set("Authorization", authorization),
  ]);

  for (const response of responses) {
    assert.equal(response.status, 403);
  }
});

test("rejects invalid or unexpected location fields", async () => {
  const donor = await registerTestDonor();

  const invalidInputs = [
    { latitude: 91, longitude: -5 },
    { latitude: -91, longitude: -5 },
    { latitude: 34, longitude: 181 },
    { latitude: 34, longitude: -181 },
    { latitude: "34", longitude: -5 },
    { latitude: 34 },
    {
      latitude: 34,
      longitude: -5,
      userId: donor.session.user.id,
    },
  ];

  for (const input of invalidInputs) {
    const response = await request(app)
      .put("/api/donors/location")
      .set(
        "Authorization",
        authHeader(donor.session.accessToken)
      )
      .send(input);

    assert.equal(response.status, 400);
  }

  const locations = await getStoredLocations(
    donor.donorProfile.id
  );

  assert.equal(locations.length, 0);
});

test("removes only the authenticated donor's location", async () => {
  const first = await registerLocatedDonor();

  const second = await registerLocatedDonor(
    {},
    {
      latitude: 34.05,
      longitude: -5.02,
    },
    {
      phone: "+212600000002",
    }
  );

  const response = await request(app)
    .delete("/api/donors/location")
    .set(
      "Authorization",
      authHeader(first.session.accessToken)
    );

  assert.equal(response.status, 200);

  assert.equal(
    response.body.data.isLocationShared,
    false
  );

  const firstLocations = await getStoredLocations(
    first.donorProfile.id
  );

  const secondLocations = await getStoredLocations(
    second.donorProfile.id
  );

  assert.equal(firstLocations.length, 0);
  assert.equal(secondLocations.length, 1);

  assert.equal(secondLocations[0]!.latitude, 34.05);

  assert.equal(await prisma.donorProfile.count(), 2);
});

test("removing a donor profile cascades to its stored location", async () => {
  const donor = await registerLocatedDonor();

  const response = await request(app)
    .delete("/api/profile/donor")
    .set(
      "Authorization",
      authHeader(donor.session.accessToken)
    );

  assert.equal(response.status, 200);

  const locations = await getStoredLocations(
    donor.donorProfile.id
  );

  assert.equal(locations.length, 0);
  assert.equal(await prisma.user.count(), 1);
  assert.equal(await prisma.profile.count(), 1);
});

test("rejects unauthenticated location operations", async () => {
  const responses = await Promise.all([
    request(app).get("/api/donors/location"),
    request(app).put("/api/donors/location"),
    request(app).delete("/api/donors/location"),
  ]);

  for (const response of responses) {
    assert.equal(response.status, 401);
  }
});