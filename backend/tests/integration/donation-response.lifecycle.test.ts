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
  registerTestUser,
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

// ACCEPTANCE

test("accepts a response and creates its conversation", async () => {
  const {
    owner,
    donationResponse,
  } = await createDonationScenario();

  const response =
    await changeDonationResponseStatus(
      owner.session.accessToken,
      donationResponse.id,
      "ACCEPTED"
    );

  assert.equal(response.status, 200);

  assert.equal(
    response.body.data.status,
    "ACCEPTED"
  );

  const stored =
    await prisma.donationResponse.findUniqueOrThrow({
      where: {
        id: donationResponse.id,
      },
    });

  assert.equal(stored.status, "ACCEPTED");

  const conversation =
    await prisma.conversation.findUniqueOrThrow({
      where: {
        donationResponseId: donationResponse.id,
      },
    });

  assert.equal(
    conversation.donationResponseId,
    donationResponse.id
  );

  assert.equal(
    await prisma.conversation.count(),
    1
  );
});

// DECLINING

test("declines a pending response without creating a conversation", async () => {
  const {
    owner,
    donor,
    donationResponse,
  } = await createDonationScenario();

  const response =
    await changeDonationResponseStatus(
      owner.session.accessToken,
      donationResponse.id,
      "DECLINED"
    );

  assert.equal(response.status, 200);

  const stored =
    await prisma.donationResponse.findUniqueOrThrow({
      where: {
        id: donationResponse.id,
      },
    });

  assert.equal(stored.status, "DECLINED");

  assert.equal(
    await prisma.conversation.count(),
    0
  );

  // A declined response cannot subsequently be accepted.
  const accept =
    await changeDonationResponseStatus(
      owner.session.accessToken,
      donationResponse.id,
      "ACCEPTED"
    );

  assert.equal(accept.status, 409);

  // A declined response cannot be withdrawn.
  const withdraw =
    await changeDonationResponseStatus(
      donor.session.accessToken,
      donationResponse.id,
      "WITHDRAWN"
    );

  assert.equal(withdraw.status, 409);
});

// WITHDRAWAL

test("allows a donor to withdraw a pending response", async () => {
  const {
    donor,
    donationResponse,
  } = await createDonationScenario();

  const response =
    await changeDonationResponseStatus(
      donor.session.accessToken,
      donationResponse.id,
      "WITHDRAWN"
    );

  assert.equal(response.status, 200);

  const stored =
    await prisma.donationResponse.findUniqueOrThrow({
      where: {
        id: donationResponse.id,
      },
    });

  assert.equal(stored.status, "WITHDRAWN");

  assert.equal(
    await prisma.conversation.count(),
    0
  );
});

test("allows withdrawal after acceptance and preserves the conversation", async () => {
  const {
    owner,
    donor,
    donationResponse,
  } = await createDonationScenario();

  const accepted =
    await changeDonationResponseStatus(
      owner.session.accessToken,
      donationResponse.id,
      "ACCEPTED"
    );

  assert.equal(accepted.status, 200);

  const withdrawn =
    await changeDonationResponseStatus(
      donor.session.accessToken,
      donationResponse.id,
      "WITHDRAWN"
    );

  assert.equal(withdrawn.status, 200);

  const stored =
    await prisma.donationResponse.findUniqueOrThrow({
      where: {
        id: donationResponse.id,
      },
    });

  assert.equal(stored.status, "WITHDRAWN");

  assert.equal(
    await prisma.conversation.count(),
    1
  );
});

// AUTHORIZATION

test("enforces requester and donor status permissions", async () => {
  const {
    owner,
    donor,
    donationResponse,
  } = await createDonationScenario();

  const outsider = await registerTestUser();

  const donorAccept =
    await changeDonationResponseStatus(
      donor.session.accessToken,
      donationResponse.id,
      "ACCEPTED"
    );

  assert.equal(donorAccept.status, 403);

  const donorDecline =
    await changeDonationResponseStatus(
      donor.session.accessToken,
      donationResponse.id,
      "DECLINED"
    );

  assert.equal(donorDecline.status, 403);

  const ownerWithdraw =
    await changeDonationResponseStatus(
      owner.session.accessToken,
      donationResponse.id,
      "WITHDRAWN"
    );

  assert.equal(ownerWithdraw.status, 403);

  const outsiderAccept =
    await changeDonationResponseStatus(
      outsider.session.accessToken,
      donationResponse.id,
      "ACCEPTED"
    );

  assert.equal(outsiderAccept.status, 403);

  const stored =
    await prisma.donationResponse.findUniqueOrThrow({
      where: {
        id: donationResponse.id,
      },
    });

  assert.equal(stored.status, "PENDING");

  assert.equal(
    await prisma.conversation.count(),
    0
  );
});

// RECHECK DONOR ELIGIBILITY

test("rechecks donor availability before acceptance", async () => {
  const {
    owner,
    donor,
    donationResponse,
  } = await createDonationScenario();

  await prisma.donorProfile.update({
    where: {
      userId: donor.session.user.id,
    },
    data: {
      isAvailable: false,
    },
  });

  const response =
    await changeDonationResponseStatus(
      owner.session.accessToken,
      donationResponse.id,
      "ACCEPTED"
    );

  assert.equal(response.status, 409);

  const stored =
    await prisma.donationResponse.findUniqueOrThrow({
      where: {
        id: donationResponse.id,
      },
    });

  assert.equal(stored.status, "PENDING");

  assert.equal(
    await prisma.conversation.count(),
    0
  );
});

test("rechecks blood compatibility before acceptance", async () => {
  const {
    owner,
    donor,
    donationResponse,
  } = await createDonationScenario();

  await prisma.donorProfile.update({
    where: {
      userId: donor.session.user.id,
    },
    data: {
      bloodGroup: "B_POSITIVE",
    },
  });

  const response =
    await changeDonationResponseStatus(
      owner.session.accessToken,
      donationResponse.id,
      "ACCEPTED"
    );

  assert.equal(response.status, 409);

  const stored =
    await prisma.donationResponse.findUniqueOrThrow({
      where: {
        id: donationResponse.id,
      },
    });

  assert.equal(stored.status, "PENDING");

  assert.equal(
    await prisma.conversation.count(),
    0
  );
});

// CLOSED REQUEST PROTECTION

test("rejects response modifications after the request closes", async () => {
  const {
    owner,
    donor,
    donationResponse,
  } = await createDonationScenario();

  await prisma.bloodRequest.update({
    where: {
      id: owner.bloodRequest.id,
    },
    data: {
      status: "FULFILLED",
    },
  });

  const accept =
    await changeDonationResponseStatus(
      owner.session.accessToken,
      donationResponse.id,
      "ACCEPTED"
    );

  assert.equal(accept.status, 409);

  const withdraw =
    await changeDonationResponseStatus(
      donor.session.accessToken,
      donationResponse.id,
      "WITHDRAWN"
    );

  assert.equal(withdraw.status, 409);

  const stored =
    await prisma.donationResponse.findUniqueOrThrow({
      where: {
        id: donationResponse.id,
      },
    });

  assert.equal(stored.status, "PENDING");

  assert.equal(
    await prisma.conversation.count(),
    0
  );
});