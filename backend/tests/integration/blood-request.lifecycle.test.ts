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
  registerRequester,
  registerTestUser,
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

// UPDATING REQUESTS

test("allows the owner to update an open request", async () => {
  const { session, bloodRequest } =
    await registerRequester();

  const response = await request(app)
    .patch(`/api/requests/${bloodRequest.id}`)
    .set(
      "Authorization",
      authHeader(session.accessToken)
    )
    .send({
      unitsNeeded: 4,
      urgency: "CRITICAL",
      description: "Updated test description",
    });

  assert.equal(response.status, 200);

  const stored =
    await prisma.bloodRequest.findUniqueOrThrow({
      where: {
        id: bloodRequest.id,
      },
    });

  assert.equal(stored.unitsNeeded, 4);
  assert.equal(stored.urgency, "CRITICAL");

  assert.equal(
    stored.description,
    "Updated test description"
  );

  assert.equal(stored.status, "OPEN");
});

test("prevents another user from modifying a request", async () => {
  const owner = await registerRequester();

  const other = await registerTestUser();

  const response = await request(app)
    .patch(`/api/requests/${owner.bloodRequest.id}`)
    .set(
      "Authorization",
      authHeader(other.session.accessToken)
    )
    .send({
      unitsNeeded: 10,
    });

  assert.equal(response.status, 403);

  const stored =
    await prisma.bloodRequest.findUniqueOrThrow({
      where: {
        id: owner.bloodRequest.id,
      },
    });

  assert.equal(stored.unitsNeeded, 2);
});

test("rejects an empty update", async () => {
  const { session, bloodRequest } =
    await registerRequester();

  const response = await request(app)
    .patch(`/api/requests/${bloodRequest.id}`)
    .set(
      "Authorization",
      authHeader(session.accessToken)
    )
    .send({});

  assert.equal(response.status, 400);
});

test("rejects attempts to inject ownership or status fields", async () => {
  const owner = await registerRequester();

  const other = await registerTestUser();

  const authorization =
    authHeader(owner.session.accessToken);

  const ownershipResponse = await request(app)
    .patch(`/api/requests/${owner.bloodRequest.id}`)
    .set("Authorization", authorization)
    .send({
      userId: other.session.user.id,
      unitsNeeded: 10,
    });

  assert.equal(ownershipResponse.status, 400);

  const statusResponse = await request(app)
    .patch(`/api/requests/${owner.bloodRequest.id}`)
    .set("Authorization", authorization)
    .send({
      status: "FULFILLED",
    });

  assert.equal(statusResponse.status, 400);

  const stored =
    await prisma.bloodRequest.findUniqueOrThrow({
      where: {
        id: owner.bloodRequest.id,
      },
    });

  assert.equal(stored.userId, owner.session.user.id);
  assert.equal(stored.status, "OPEN");
  assert.equal(stored.unitsNeeded, 2);
});

// STATUS TRANSITIONS

for (const status of [
  "FULFILLED",
  "CANCELLED",
] as const) {
  test(`allows the owner to mark a request as ${status}`, async () => {
    const { session, bloodRequest } =
      await registerRequester();

    const response = await request(app)
      .patch(
        `/api/requests/${bloodRequest.id}/status`
      )
      .set(
        "Authorization",
        authHeader(session.accessToken)
      )
      .send({ status });

    assert.equal(response.status, 200);

    assert.equal(
      response.body.data.status,
      status
    );

    const stored =
      await prisma.bloodRequest.findUniqueOrThrow({
        where: {
          id: bloodRequest.id,
        },
      });

    assert.equal(stored.status, status);
  });
}

test("prevents another user from changing request status", async () => {
  const owner = await registerRequester();

  const other = await registerTestUser();

  const response = await request(app)
    .patch(
      `/api/requests/${owner.bloodRequest.id}/status`
    )
    .set(
      "Authorization",
      authHeader(other.session.accessToken)
    )
    .send({
      status: "CANCELLED",
    });

  assert.equal(response.status, 403);

  const stored =
    await prisma.bloodRequest.findUniqueOrThrow({
      where: {
        id: owner.bloodRequest.id,
      },
    });

  assert.equal(stored.status, "OPEN");
});

test("rejects modifications and transitions after fulfillment", async () => {
  const { session, bloodRequest } =
    await registerRequester();

  const authorization =
    authHeader(session.accessToken);

  const fulfilled = await request(app)
    .patch(
      `/api/requests/${bloodRequest.id}/status`
    )
    .set("Authorization", authorization)
    .send({
      status: "FULFILLED",
    });

  assert.equal(fulfilled.status, 200);

  const update = await request(app)
    .patch(`/api/requests/${bloodRequest.id}`)
    .set("Authorization", authorization)
    .send({
      unitsNeeded: 5,
    });

  assert.equal(update.status, 409);

  const cancel = await request(app)
    .patch(
      `/api/requests/${bloodRequest.id}/status`
    )
    .set("Authorization", authorization)
    .send({
      status: "CANCELLED",
    });

  assert.equal(cancel.status, 409);

  const stored =
    await prisma.bloodRequest.findUniqueOrThrow({
      where: {
        id: bloodRequest.id,
      },
    });

  assert.equal(stored.status, "FULFILLED");
  assert.equal(stored.unitsNeeded, 2);
});

test("rejects reopening a cancelled request", async () => {
  const { session, bloodRequest } =
    await registerRequester();

  const authorization =
    authHeader(session.accessToken);

  const cancelled = await request(app)
    .patch(
      `/api/requests/${bloodRequest.id}/status`
    )
    .set("Authorization", authorization)
    .send({
      status: "CANCELLED",
    });

  assert.equal(cancelled.status, 200);

  const reopened = await request(app)
    .patch(
      `/api/requests/${bloodRequest.id}/status`
    )
    .set("Authorization", authorization)
    .send({
      status: "OPEN",
    });

  assert.equal(reopened.status, 400);

  const stored =
    await prisma.bloodRequest.findUniqueOrThrow({
      where: {
        id: bloodRequest.id,
      },
    });

  assert.equal(stored.status, "CANCELLED");
});

test("rejects modifications and fulfillment of expired requests", async () => {
  const { session, bloodRequest } =
    await registerRequester();

  await prisma.bloodRequest.update({
    where: {
      id: bloodRequest.id,
    },
    data: {
      neededBy: new Date(Date.now() - 1000),
    },
  });

  const authorization =
    authHeader(session.accessToken);

  const update = await request(app)
    .patch(`/api/requests/${bloodRequest.id}`)
    .set("Authorization", authorization)
    .send({
      unitsNeeded: 5,
    });

  assert.equal(update.status, 409);

  const fulfill = await request(app)
    .patch(
      `/api/requests/${bloodRequest.id}/status`
    )
    .set("Authorization", authorization)
    .send({
      status: "FULFILLED",
    });

  assert.equal(fulfill.status, 409);

  const stored =
    await prisma.bloodRequest.findUniqueOrThrow({
      where: {
        id: bloodRequest.id,
      },
    });

  assert.equal(stored.status, "EXPIRED");
  assert.equal(stored.unitsNeeded, 2);
});

// GEOLOCATED REQUEST PROTECTION

test("protects hospital, city, blood group and coordinates of geolocated requests", async () => {
  const { session, bloodRequest } =
    await registerRequester({
      latitude: 34.0331,
      longitude: -5.0003,
    });

  const authorization =
    authHeader(session.accessToken);

  for (const fields of [
    { hospital: "Another Hospital" },
    { city: "Rabat" },
    { bloodGroup: "B_POSITIVE" },
  ]) {
    const response = await request(app)
      .patch(`/api/requests/${bloodRequest.id}`)
      .set("Authorization", authorization)
      .send(fields);

    assert.equal(response.status, 409);
  }

  const coordinates = await request(app)
    .patch(`/api/requests/${bloodRequest.id}`)
    .set("Authorization", authorization)
    .send({
      latitude: 33,
      longitude: -7,
    });

  assert.equal(coordinates.status, 400);

  const allowed = await request(app)
    .patch(`/api/requests/${bloodRequest.id}`)
    .set("Authorization", authorization)
    .send({
      unitsNeeded: 3,
    });

  assert.equal(allowed.status, 200);

  const stored =
    await prisma.bloodRequest.findUniqueOrThrow({
      where: {
        id: bloodRequest.id,
      },
    });

  assert.equal(stored.city, "Fes");
  assert.equal(stored.hospital, "Test Hospital");
  assert.equal(stored.bloodGroup, "A_POSITIVE");
  assert.equal(stored.latitude, 34.0331);
  assert.equal(stored.longitude, -5.0003);
  assert.equal(stored.unitsNeeded, 3);
});

// DONATION RESPONSE PROTECTION

test("prevents changing the blood group after a donor responds", async () => {
  const owner = await registerRequester();

  const donor = await registerTestDonor();

  await prisma.donationResponse.create({
    data: {
      requestId: owner.bloodRequest.id,
      donorId: donor.session.user.id,
      status: "PENDING",
    },
  });

  const response = await request(app)
    .patch(`/api/requests/${owner.bloodRequest.id}`)
    .set(
      "Authorization",
      authHeader(owner.session.accessToken)
    )
    .send({
      bloodGroup: "B_POSITIVE",
    });

  assert.equal(response.status, 409);

  const stored =
    await prisma.bloodRequest.findUniqueOrThrow({
      where: {
        id: owner.bloodRequest.id,
      },
    });

  assert.equal(stored.bloodGroup, "A_POSITIVE");

  assert.equal(
    await prisma.donationResponse.count(),
    1
  );
});

test("allows changing the blood group before any donors respond", async () => {
  const { session, bloodRequest } =
    await registerRequester();

  const response = await request(app)
    .patch(`/api/requests/${bloodRequest.id}`)
    .set(
      "Authorization",
      authHeader(session.accessToken)
    )
    .send({
      bloodGroup: "B_POSITIVE",
    });

  assert.equal(response.status, 200);

  const stored =
    await prisma.bloodRequest.findUniqueOrThrow({
      where: {
        id: bloodRequest.id,
      },
    });

  assert.equal(stored.bloodGroup, "B_POSITIVE");
});