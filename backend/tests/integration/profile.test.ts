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
  registerTestDonor,
  createTestProfile,
  createTestDonorProfile,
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

// PERSONAL PROFILE

test("returns an incomplete profile for a newly registered user", async () => {
  const { session } = await registerTestUser();

  const response = await request(app)
    .get("/api/profile/me")
    .set(
      "Authorization",
      authHeader(session.accessToken)
    );

  assert.equal(response.status, 200);
  assert.equal(response.body.success, true);

  const data = response.body.data;

  assert.equal(data.id, session.user.id);
  assert.equal(data.profile, null);
  assert.equal(data.donorProfile, null);
  assert.equal(data.isProfileComplete, false);
  assert.equal(data.isDonor, false);

  assert.ok(!("passwordHash" in data));
});

test("creates a personal profile", async () => {
  const { session } = await registerTestUser();

  const input = {
    phone: "+212600000001",
    city: "Fes",
  };

  const response = await request(app)
    .put("/api/profile/me")
    .set(
      "Authorization",
      authHeader(session.accessToken)
    )
    .send(input);

  assert.equal(response.status, 200);

  const storedProfile =
    await prisma.profile.findUniqueOrThrow({
      where: {
        userId: session.user.id,
      },
    });

  assert.equal(storedProfile.phone, input.phone);
  assert.equal(storedProfile.city, input.city);

  assert.equal(await prisma.profile.count(), 1);
});

test("returns a completed personal profile", async () => {
  const { session } =
    await registerUserWithProfile();

  const response = await request(app)
    .get("/api/profile/me")
    .set(
      "Authorization",
      authHeader(session.accessToken)
    );

  assert.equal(response.status, 200);

  assert.equal(
    response.body.data.isProfileComplete,
    true
  );

  assert.equal(
    response.body.data.isDonor,
    false
  );

  assert.equal(
    response.body.data.profile.city,
    "Fes"
  );
});

test("updates an existing profile without creating a duplicate", async () => {
  const { session } =
    await registerUserWithProfile();

  const updated = {
    phone: "+212600000002",
    city: "Rabat",
  };

  const response = await request(app)
    .put("/api/profile/me")
    .set(
      "Authorization",
      authHeader(session.accessToken)
    )
    .send(updated);

  assert.equal(response.status, 200);

  const profile =
    await prisma.profile.findUniqueOrThrow({
      where: {
        userId: session.user.id,
      },
    });

  assert.equal(profile.phone, updated.phone);
  assert.equal(profile.city, updated.city);

  assert.equal(await prisma.profile.count(), 1);
});

test("rejects an invalid phone number", async () => {
  const { session } = await registerTestUser();

  const response = await request(app)
    .put("/api/profile/me")
    .set(
      "Authorization",
      authHeader(session.accessToken)
    )
    .send({
      phone: "123",
      city: "Fes",
    });

  assert.equal(response.status, 400);
  assert.equal(await prisma.profile.count(), 0);
});

test("rejects an invalid city", async () => {
  const { session } = await registerTestUser();

  const response = await request(app)
    .put("/api/profile/me")
    .set(
      "Authorization",
      authHeader(session.accessToken)
    )
    .send({
      phone: "+212600000001",
      city: "",
    });

  assert.equal(response.status, 400);
  assert.equal(await prisma.profile.count(), 0);
});

// DONOR PROFILE

test("requires a personal profile before becoming a donor", async () => {
  const { session } = await registerTestUser();

  const response = await request(app)
    .put("/api/profile/donor")
    .set(
      "Authorization",
      authHeader(session.accessToken)
    )
    .send({
      bloodGroup: "O_NEGATIVE",
      isAvailable: true,
    });

  assert.equal(response.status, 400);

  assert.equal(
    await prisma.donorProfile.count(),
    0
  );
});

test("creates a donor profile", async () => {
  const { session } =
    await registerUserWithProfile();

  const response = await request(app)
    .put("/api/profile/donor")
    .set(
      "Authorization",
      authHeader(session.accessToken)
    )
    .send({
      bloodGroup: "A_POSITIVE",
      isAvailable: true,
      lastDonationAt: "2025-01-01",
    });

  assert.equal(response.status, 200);

  const donor =
    await prisma.donorProfile.findUniqueOrThrow({
      where: {
        userId: session.user.id,
      },
    });

  assert.equal(donor.bloodGroup, "A_POSITIVE");
  assert.equal(donor.isAvailable, true);

  assert.equal(
    donor.lastDonationAt?.toISOString(),
    "2025-01-01T00:00:00.000Z"
  );

  assert.equal(
    await prisma.donorProfile.count(),
    1
  );
});

test("defaults donor availability to false", async () => {
  const { session } =
    await registerUserWithProfile();

  const response = await request(app)
    .put("/api/profile/donor")
    .set(
      "Authorization",
      authHeader(session.accessToken)
    )
    .send({
      bloodGroup: "B_POSITIVE",
    });

  assert.equal(response.status, 200);

  const donor =
    await prisma.donorProfile.findUniqueOrThrow({
      where: {
        userId: session.user.id,
      },
    });

  assert.equal(donor.isAvailable, false);
  assert.equal(donor.lastDonationAt, null);
});

test("updates an existing donor profile", async () => {
  const { session } = await registerTestDonor();

  const response = await request(app)
    .put("/api/profile/donor")
    .set(
      "Authorization",
      authHeader(session.accessToken)
    )
    .send({
      bloodGroup: "AB_POSITIVE",
      isAvailable: false,
      lastDonationAt: null,
    });

  assert.equal(response.status, 200);

  const donor =
    await prisma.donorProfile.findUniqueOrThrow({
      where: {
        userId: session.user.id,
      },
    });

  assert.equal(donor.bloodGroup, "AB_POSITIVE");
  assert.equal(donor.isAvailable, false);
  assert.equal(donor.lastDonationAt, null);

  assert.equal(
    await prisma.donorProfile.count(),
    1
  );
});

test("returns the donor profile through the current user endpoint", async () => {
  const { session } = await registerTestDonor();

  const response = await request(app)
    .get("/api/profile/me")
    .set(
      "Authorization",
      authHeader(session.accessToken)
    );

  assert.equal(response.status, 200);

  assert.equal(
    response.body.data.isProfileComplete,
    true
  );

  assert.equal(
    response.body.data.isDonor,
    true
  );

  assert.equal(
    response.body.data.donorProfile.bloodGroup,
    "O_NEGATIVE"
  );
});

test("rejects an invalid blood group", async () => {
  const { session } =
    await registerUserWithProfile();

  const response = await request(app)
    .put("/api/profile/donor")
    .set(
      "Authorization",
      authHeader(session.accessToken)
    )
    .send({
      bloodGroup: "INVALID_GROUP",
      isAvailable: true,
    });

  assert.equal(response.status, 400);

  assert.equal(
    await prisma.donorProfile.count(),
    0
  );
});

test("rejects a future donation date", async () => {
  const { session } =
    await registerUserWithProfile();

  const futureDate = new Date(
    Date.now() + 2 * 24 * 60 * 60 * 1000
  )
    .toISOString()
    .slice(0, 10);

  const response = await request(app)
    .put("/api/profile/donor")
    .set(
      "Authorization",
      authHeader(session.accessToken)
    )
    .send({
      bloodGroup: "O_NEGATIVE",
      isAvailable: true,
      lastDonationAt: futureDate,
    });

  assert.equal(response.status, 400);

  assert.equal(
    await prisma.donorProfile.count(),
    0
  );
});

// DONOR AVAILABILITY

test("updates donor availability", async () => {
  const { session } = await registerTestDonor();

  const response = await request(app)
    .patch("/api/profile/donor/availability")
    .set(
      "Authorization",
      authHeader(session.accessToken)
    )
    .send({
      isAvailable: false,
    });

  assert.equal(response.status, 200);

  assert.equal(
    response.body.data.isAvailable,
    false
  );

  const donor =
    await prisma.donorProfile.findUniqueOrThrow({
      where: {
        userId: session.user.id,
      },
    });

  assert.equal(donor.isAvailable, false);
});

test("rejects availability updates for non-donors", async () => {
  const { session } =
    await registerUserWithProfile();

  const response = await request(app)
    .patch("/api/profile/donor/availability")
    .set(
      "Authorization",
      authHeader(session.accessToken)
    )
    .send({
      isAvailable: true,
    });

  assert.equal(response.status, 404);
});

test("rejects invalid availability values", async () => {
  const { session } = await registerTestDonor();

  const response = await request(app)
    .patch("/api/profile/donor/availability")
    .set(
      "Authorization",
      authHeader(session.accessToken)
    )
    .send({
      isAvailable: "false",
    });

  assert.equal(response.status, 400);

  const donor =
    await prisma.donorProfile.findUniqueOrThrow({
      where: {
        userId: session.user.id,
      },
    });

  assert.equal(donor.isAvailable, true);
});

// DONOR PROFILE DELETION

test("removes the donor profile but preserves the user and personal profile", async () => {
  const { session } = await registerTestDonor();

  const response = await request(app)
    .delete("/api/profile/donor")
    .set(
      "Authorization",
      authHeader(session.accessToken)
    );

  assert.equal(response.status, 200);

  assert.equal(
    await prisma.donorProfile.count(),
    0
  );

  assert.equal(await prisma.user.count(), 1);
  assert.equal(await prisma.profile.count(), 1);
  assert.equal(await prisma.session.count(), 1);

  const me = await request(app)
    .get("/api/profile/me")
    .set(
      "Authorization",
      authHeader(session.accessToken)
    );

  assert.equal(me.status, 200);
  assert.equal(me.body.data.isDonor, false);
  assert.equal(me.body.data.isProfileComplete, true);
});

