import "../helpers/test-env.js";

import {
  test,
  before,
  beforeEach,
  after,
} from "node:test";

import assert from "node:assert/strict";
import request from "supertest";
import { randomUUID } from "node:crypto";

import app from "../../src/app.js";

import {
  prisma,
  connectTestDatabase,
  resetTestDatabase,
  disconnectTestDatabase,
} from "../helpers/test-database.js";

import {
  registerRequester,
  registerTestDonor,
  registerTestUser,
  createTestBloodRequest,
  createTestDonationResponse,
  sendDonationResponse,
  createDonationScenario,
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

// SUCCESSFUL CREATION

test("creates and persists a pending donation response", async () => {
  const {
    owner,
    donor,
    donationResponse,
  } = await createDonationScenario();

  assert.equal(
    donationResponse.status,
    "PENDING"
  );

  assert.equal(
    donationResponse.requestId,
    owner.bloodRequest.id
  );

  assert.equal(
    donationResponse.donorId,
    donor.session.user.id
  );

  const stored =
    await prisma.donationResponse.findUniqueOrThrow({
      where: {
        id: donationResponse.id,
      },
    });

  assert.equal(stored.status, "PENDING");

  assert.equal(
    stored.donorId,
    donor.session.user.id
  );

  assert.equal(
    stored.requestId,
    owner.bloodRequest.id
  );

  assert.equal(
    stored.message,
    "I am available to donate."
  );

  assert.equal(
    await prisma.donationResponse.count(),
    1
  );

  // A pending response must not create a conversation.
  assert.equal(
    await prisma.conversation.count(),
    0
  );

  // Sensitive information must not be exposed.
  assert.ok(
    !("passwordHash" in donationResponse.donor)
  );

  assert.ok(
    !("email" in donationResponse.donor)
  );

  assert.ok(
    !("phone" in donationResponse.donor.profile)
  );
});

// ELIGIBILITY

test("rejects an incompatible donor", async () => {
  const owner = await registerRequester();

  const donor = await registerTestDonor({
    bloodGroup: "B_POSITIVE",
  }, {
    phone: "+212600000002",
  });

  const response = await sendDonationResponse(
    donor.session.accessToken,
    owner.bloodRequest.id
  );

  assert.equal(response.status, 400);

  assert.equal(
    await prisma.donationResponse.count(),
    0
  );
});

test("rejects an unavailable donor", async () => {
  const owner = await registerRequester();

  const donor = await registerTestDonor({
    isAvailable: false,
  }, {
    phone: "+212600000002",
  });

  const response = await sendDonationResponse(
    donor.session.accessToken,
    owner.bloodRequest.id
  );

  assert.equal(response.status, 409);

  assert.equal(
    await prisma.donationResponse.count(),
    0
  );
});

test("rejects users without donor profiles", async () => {
  const owner = await registerRequester();

  const user = await registerTestUser();

  const response = await sendDonationResponse(
    user.session.accessToken,
    owner.bloodRequest.id
  );

  assert.equal(response.status, 403);

  assert.equal(
    await prisma.donationResponse.count(),
    0
  );
});

test("prevents donors from responding to their own requests", async () => {
  const donor = await registerTestDonor();

  const bloodRequest =
    await createTestBloodRequest(
      donor.session.accessToken
    );

  const response = await sendDonationResponse(
    donor.session.accessToken,
    bloodRequest.id
  );

  assert.equal(response.status, 400);

  assert.equal(
    await prisma.donationResponse.count(),
    0
  );
});

// DUPLICATE PROTECTION

test("rejects duplicate donation responses", async () => {
  const {
    owner,
    donor,
    donationResponse,
  } = await createDonationScenario();

  const duplicate = await sendDonationResponse(
    donor.session.accessToken,
    owner.bloodRequest.id
  );

  assert.equal(duplicate.status, 409);

  assert.equal(
    await prisma.donationResponse.count(),
    1
  );

  const stored =
    await prisma.donationResponse.findFirstOrThrow();

  assert.equal(
    stored.id,
    donationResponse.id
  );

  assert.equal(stored.status, "PENDING");
});

// REQUEST STATE

test("rejects responses to fulfilled or cancelled requests", async () => {
  const owner = await registerRequester();

  const donor = await registerTestDonor(
    {},
    {
      phone: "+212600000002",
    }
  );

  for (const status of [
    "FULFILLED",
    "CANCELLED",
  ] as const) {
    await prisma.bloodRequest.update({
      where: {
        id: owner.bloodRequest.id,
      },
      data: { status },
    });

    const response = await sendDonationResponse(
      donor.session.accessToken,
      owner.bloodRequest.id
    );

    assert.equal(response.status, 409);
  }

  assert.equal(
    await prisma.donationResponse.count(),
    0
  );
});

test("rejects responses to requests past their deadline", async () => {
  const owner = await registerRequester();

  const donor = await registerTestDonor(
    {},
    {
      phone: "+212600000002",
    }
  );

  await prisma.bloodRequest.update({
    where: {
      id: owner.bloodRequest.id,
    },
    data: {
      neededBy: new Date(Date.now() - 1000),
    },
  });

  const response = await sendDonationResponse(
    donor.session.accessToken,
    owner.bloodRequest.id
  );

  assert.equal(response.status, 409);

  assert.equal(
    await prisma.donationResponse.count(),
    0
  );
});

test("returns 404 for a nonexistent blood request", async () => {
  const donor = await registerTestDonor();

  const response = await sendDonationResponse(
    donor.session.accessToken,
    randomUUID()
  );

  assert.equal(response.status, 404);
});

// VALIDATION

test("rejects malformed donation response inputs", async () => {
  const { session } = await registerTestUser();

  const invalidInputs = [
    {
      requestId: "invalid-id",
    },
    {
      requestId: randomUUID(),
      message: "x".repeat(501),
    },
    {
      requestId: randomUUID(),
      message: 123,
    },
    {
      requestId: randomUUID(),
      donorId: randomUUID(),
    },
    {
      requestId: randomUUID(),
      status: "ACCEPTED",
    },
  ];

  for (const input of invalidInputs) {
    const response = await request(app)
      .post("/api/responses")
      .set(
        "Authorization",
        authHeader(session.accessToken)
      )
      .send(input);

    assert.equal(response.status, 400);
  }

  assert.equal(
    await prisma.donationResponse.count(),
    0
  );
});

test("rejects unauthenticated donation responses", async () => {
  const response = await request(app)
    .post("/api/responses")
    .send({
      requestId: randomUUID(),
    });

  assert.equal(response.status, 401);
});