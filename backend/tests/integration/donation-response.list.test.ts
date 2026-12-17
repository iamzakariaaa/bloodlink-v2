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
  registerTestDonor,
  registerTestUser,
  createDonationScenario,
  createTestDonationResponse,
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

test("returns only the authenticated donor's responses", async () => {
  const {
    owner,
    donor,
    donationResponse,
  } = await createDonationScenario();

  const anotherDonor =
    await registerTestDonor(
      {},
      {
        phone: "+212600000003",
      }
    );

  await createTestDonationResponse(
    anotherDonor.session.accessToken,
    owner.bloodRequest.id
  );

  const response = await request(app)
    .get("/api/responses/mine")
    .set(
      "Authorization",
      authHeader(donor.session.accessToken)
    );

  assert.equal(response.status, 200);

  const data = response.body.data;

  assert.equal(data.responses.length, 1);
  assert.equal(data.pagination.total, 1);

  assert.equal(
    data.responses[0].id,
    donationResponse.id
  );

  assert.equal(
    data.responses[0].donorId,
    donor.session.user.id
  );
});

test("allows the requester to view incoming responses", async () => {
  const {
    owner,
    donationResponse,
  } = await createDonationScenario();

  const response = await request(app)
    .get(
      `/api/responses/request/${owner.bloodRequest.id}`
    )
    .set(
      "Authorization",
      authHeader(owner.session.accessToken)
    );

  assert.equal(response.status, 200);

  assert.equal(
    response.body.data.responses.length,
    1
  );

  assert.equal(
    response.body.data.responses[0].id,
    donationResponse.id
  );
});

test("prevents non-owners from viewing incoming responses", async () => {
  const {
    owner,
    donor,
  } = await createDonationScenario();

  const response = await request(app)
    .get(
      `/api/responses/request/${owner.bloodRequest.id}`
    )
    .set(
      "Authorization",
      authHeader(donor.session.accessToken)
    );

  assert.equal(response.status, 403);
});

test("returns the current donor's individual response", async () => {
  const {
    owner,
    donor,
    donationResponse,
  } = await createDonationScenario();

  const response = await request(app)
    .get(
      `/api/responses/request/${owner.bloodRequest.id}/mine`
    )
    .set(
      "Authorization",
      authHeader(donor.session.accessToken)
    );

  assert.equal(response.status, 200);

  assert.equal(
    response.body.data.id,
    donationResponse.id
  );
});

test("returns null when the current user has not responded", async () => {
  const { owner } =
    await createDonationScenario();

  const outsider = await registerTestUser();

  const response = await request(app)
    .get(
      `/api/responses/request/${owner.bloodRequest.id}/mine`
    )
    .set(
      "Authorization",
      authHeader(outsider.session.accessToken)
    );

  assert.equal(response.status, 200);
  assert.equal(response.body.data, null);
});

test("paginates the donor's responses", async () => {
  const {
    owner,
    donor,
  } = await createDonationScenario();

  for (let i = 0; i < 2; i++) {
    const bloodRequest =
      await createTestBloodRequest(
        owner.session.accessToken
      );

    await createTestDonationResponse(
      donor.session.accessToken,
      bloodRequest.id
    );
  }

  const authorization =
    authHeader(donor.session.accessToken);

  const first = await request(app)
    .get("/api/responses/mine")
    .query({
      page: 1,
      limit: 2,
    })
    .set("Authorization", authorization);

  const second = await request(app)
    .get("/api/responses/mine")
    .query({
      page: 2,
      limit: 2,
    })
    .set("Authorization", authorization);

  assert.equal(first.status, 200);
  assert.equal(second.status, 200);

  assert.equal(
    first.body.data.responses.length,
    2
  );

  assert.equal(
    second.body.data.responses.length,
    1
  );

  assert.deepEqual(
    first.body.data.pagination,
    {
      page: 1,
      limit: 2,
      total: 3,
      totalPages: 2,
    }
  );

  const ids = [
    ...first.body.data.responses,
    ...second.body.data.responses,
  ].map((item) => item.id);

  assert.equal(new Set(ids).size, 3);
});