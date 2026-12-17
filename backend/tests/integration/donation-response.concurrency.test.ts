import "../helpers/test-env.js";

import {
  test,
  before,
  beforeEach,
  after,
} from "node:test";

import assert from "node:assert/strict";

import {
  prisma,
  connectTestDatabase,
  resetTestDatabase,
  disconnectTestDatabase,
} from "../helpers/test-database.js";

import {
  registerRequester,
  registerTestDonor,
  sendDonationResponse,
  createDonationScenario,
  changeDonationResponseStatus,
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

// CONCURRENT RESPONSE CREATION

test("prevents duplicate responses from concurrent requests", async () => {
  const owner = await registerRequester();

  const donor = await registerTestDonor(
    {},
    {
      phone: "+212600000002",
    }
  );

  const [first, second] = await Promise.all([
    sendDonationResponse(
      donor.session.accessToken,
      owner.bloodRequest.id
    ),

    sendDonationResponse(
      donor.session.accessToken,
      owner.bloodRequest.id
    ),
  ]);

  const statuses = [
    first.status,
    second.status,
  ].sort((a, b) => a - b);

  assert.deepEqual(
    statuses,
    [201, 409]
  );

  const stored =
    await prisma.donationResponse.findMany({
      where: {
        requestId: owner.bloodRequest.id,
        donorId: donor.session.user.id,
      },
    });

  assert.equal(stored.length, 1);
  assert.equal(stored[0]!.status, "PENDING");
});

// CONCURRENT ACCEPTANCE

test("concurrent acceptance creates only one conversation", async () => {
  const {
    owner,
    donationResponse,
  } = await createDonationScenario();

  const [first, second] = await Promise.all([
    changeDonationResponseStatus(
      owner.session.accessToken,
      donationResponse.id,
      "ACCEPTED"
    ),

    changeDonationResponseStatus(
      owner.session.accessToken,
      donationResponse.id,
      "ACCEPTED"
    ),
  ]);

  const statuses = [
    first.status,
    second.status,
  ].sort((a, b) => a - b);

  assert.deepEqual(
    statuses,
    [200, 409]
  );

  const stored =
    await prisma.donationResponse.findUniqueOrThrow({
      where: {
        id: donationResponse.id,
      },
    });

  assert.equal(stored.status, "ACCEPTED");

  assert.equal(
    await prisma.conversation.count({
      where: {
        donationResponseId: donationResponse.id,
      },
    }),
    1
  );
});

// CONFLICTING STATUS TRANSITIONS

test("concurrent acceptance and decline produce one consistent result", async () => {
  const {
    owner,
    donationResponse,
  } = await createDonationScenario();

  const [accepted, declined] = await Promise.all([
    changeDonationResponseStatus(
      owner.session.accessToken,
      donationResponse.id,
      "ACCEPTED"
    ),

    changeDonationResponseStatus(
      owner.session.accessToken,
      donationResponse.id,
      "DECLINED"
    ),
  ]);

  const statuses = [
    accepted.status,
    declined.status,
  ].sort((a, b) => a - b);

  assert.deepEqual(
    statuses,
    [200, 409]
  );

  const expectedStatus =
    accepted.status === 200
      ? "ACCEPTED"
      : "DECLINED";

  const stored =
    await prisma.donationResponse.findUniqueOrThrow({
      where: {
        id: donationResponse.id,
      },
    });

  assert.equal(
    stored.status,
    expectedStatus
  );

  const conversationCount =
    await prisma.conversation.count({
      where: {
        donationResponseId: donationResponse.id,
      },
    });

  assert.equal(
    conversationCount,
    expectedStatus === "ACCEPTED" ? 1 : 0
  );
});