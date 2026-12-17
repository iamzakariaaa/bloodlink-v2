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
  registerUserWithProfile,
  registerTestDonor,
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

// AUTHORIZATION

test("rejects unauthenticated profile requests", async () => {
  const responses = await Promise.all([
    request(app).get("/api/profile/me"),

    request(app).put("/api/profile/me"),

    request(app).put("/api/profile/donor"),

    request(app).patch(
      "/api/profile/donor/availability"
    ),

    request(app).delete("/api/profile/donor"),
  ]);

  for (const response of responses) {
    assert.equal(response.status, 401);
  }
});

test("cannot modify another user's personal profile through an injected userId", async () => {
  const first = await registerUserWithProfile({
    city: "Fes",
    phone: "+212600000001",
  });

  const second = await registerUserWithProfile({
    city: "Rabat",
    phone: "+212600000002",
  });

  const response = await request(app)
    .put("/api/profile/me")
    .set(
      "Authorization",
      authHeader(first.session.accessToken)
    )
    .send({
      userId: second.session.user.id,
      city: "Casablanca",
      phone: "+212600000003",
    });

  assert.equal(response.status, 200);

  const firstProfile =
    await prisma.profile.findUniqueOrThrow({
      where: {
        userId: first.session.user.id,
      },
    });

  const secondProfile =
    await prisma.profile.findUniqueOrThrow({
      where: {
        userId: second.session.user.id,
      },
    });

  assert.equal(firstProfile.city, "Casablanca");
  assert.equal(secondProfile.city, "Rabat");

  assert.equal(
    secondProfile.phone,
    "+212600000002"
  );
});

test("removing a donor profile does not affect another donor", async () => {
  const first = await registerTestDonor();

  const second = await registerTestDonor(
    {
      bloodGroup: "A_POSITIVE",
    },
    {
      phone: "+212600000002",
    }
  );

  const response = await request(app)
    .delete("/api/profile/donor")
    .set(
      "Authorization",
      authHeader(first.session.accessToken)
    );

  assert.equal(response.status, 200);

  const firstDonor =
    await prisma.donorProfile.findUnique({
      where: {
        userId: first.session.user.id,
      },
    });

  const secondDonor =
    await prisma.donorProfile.findUnique({
      where: {
        userId: second.session.user.id,
      },
    });

  assert.equal(firstDonor, null);
  assert.ok(secondDonor);

  assert.equal(
    secondDonor.bloodGroup,
    "A_POSITIVE"
  );

  assert.equal(
    await prisma.donorProfile.count(),
    1
  );
});