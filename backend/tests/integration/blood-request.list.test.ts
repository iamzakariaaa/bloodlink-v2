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
  registerTestUser,
  registerRequester,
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

// LISTING

test("returns only open and unexpired requests", async () => {
  const { session, bloodRequest } =
    await registerRequester();

  const fulfilled =
    await createTestBloodRequest(
      session.accessToken
    );

  const cancelled =
    await createTestBloodRequest(
      session.accessToken
    );

  const overdue =
    await createTestBloodRequest(
      session.accessToken
    );

  await prisma.bloodRequest.update({
    where: { id: fulfilled.id },
    data: { status: "FULFILLED" },
  });

  await prisma.bloodRequest.update({
    where: { id: cancelled.id },
    data: { status: "CANCELLED" },
  });

  await prisma.bloodRequest.update({
    where: { id: overdue.id },
    data: {
      neededBy: new Date(Date.now() - 1000),
    },
  });

  const response = await request(app)
    .get("/api/requests")
    .set(
      "Authorization",
      authHeader(session.accessToken)
    );

  assert.equal(response.status, 200);

  const data = response.body.data;

  assert.equal(data.requests.length, 1);
  assert.equal(data.requests[0].id, bloodRequest.id);
  assert.equal(data.pagination.total, 1);

  const expired =
    await prisma.bloodRequest.findUniqueOrThrow({
      where: {
        id: overdue.id,
      },
    });

  assert.equal(expired.status, "EXPIRED");
});

test("returns an empty list when no requests exist", async () => {
  const { session } = await registerTestUser();

  const response = await request(app)
    .get("/api/requests")
    .set(
      "Authorization",
      authHeader(session.accessToken)
    );

  assert.equal(response.status, 200);

  assert.deepEqual(
    response.body.data.requests,
    []
  );

  assert.equal(
    response.body.data.pagination.total,
    0
  );

  assert.equal(
    response.body.data.pagination.totalPages,
    0
  );
});

// FILTERING

test("filters requests by blood group", async () => {
  const { session, bloodRequest } =
    await registerRequester({
      bloodGroup: "A_POSITIVE",
    });

  await createTestBloodRequest(
    session.accessToken,
    {
      bloodGroup: "O_NEGATIVE",
    }
  );

  const response = await request(app)
    .get("/api/requests")
    .query({
      bloodGroup: "A_POSITIVE",
    })
    .set(
      "Authorization",
      authHeader(session.accessToken)
    );

  assert.equal(response.status, 200);

  const data = response.body.data;

  assert.equal(data.requests.length, 1);
  assert.equal(data.requests[0].id, bloodRequest.id);
  assert.equal(data.pagination.total, 1);
});

test("filters requests by city case-insensitively", async () => {
  const { session, bloodRequest } =
    await registerRequester({
      city: "Fes",
    });

  await createTestBloodRequest(
    session.accessToken,
    {
      city: "Rabat",
    }
  );

  const response = await request(app)
    .get("/api/requests")
    .query({
      city: "fES",
    })
    .set(
      "Authorization",
      authHeader(session.accessToken)
    );

  assert.equal(response.status, 200);

  assert.equal(
    response.body.data.requests.length,
    1
  );

  assert.equal(
    response.body.data.requests[0].id,
    bloodRequest.id
  );
});

test("filters requests by urgency", async () => {
  const { session, bloodRequest } =
    await registerRequester({
      urgency: "CRITICAL",
    });

  await createTestBloodRequest(
    session.accessToken,
    {
      urgency: "NORMAL",
    }
  );

  const response = await request(app)
    .get("/api/requests")
    .query({
      urgency: "CRITICAL",
    })
    .set(
      "Authorization",
      authHeader(session.accessToken)
    );

  assert.equal(response.status, 200);

  assert.equal(
    response.body.data.requests.length,
    1
  );

  assert.equal(
    response.body.data.requests[0].id,
    bloodRequest.id
  );
});

// ORDERING

test("prioritizes critical requests before urgent and normal requests", async () => {
  const { session } =
    await registerRequester({
      urgency: "NORMAL",
    });

  await createTestBloodRequest(
    session.accessToken,
    {
      urgency: "CRITICAL",
    }
  );

  await createTestBloodRequest(
    session.accessToken,
    {
      urgency: "URGENT",
    }
  );

  const response = await request(app)
    .get("/api/requests")
    .set(
      "Authorization",
      authHeader(session.accessToken)
    );

  assert.equal(response.status, 200);

  assert.deepEqual(
    response.body.data.requests.map(
      (item: { urgency: string }) =>
        item.urgency
    ),
    ["CRITICAL", "URGENT", "NORMAL"]
  );
});

// PAGINATION

test("paginates results without overlapping records", async () => {
  const { session } =
    await registerRequester();

  for (let index = 0; index < 4; index++) {
    await createTestBloodRequest(
      session.accessToken
    );
  }

  const authorization =
    authHeader(session.accessToken);

  const first = await request(app)
    .get("/api/requests")
    .query({
      page: 1,
      limit: 2,
    })
    .set("Authorization", authorization);

  const second = await request(app)
    .get("/api/requests")
    .query({
      page: 2,
      limit: 2,
    })
    .set("Authorization", authorization);

  const third = await request(app)
    .get("/api/requests")
    .query({
      page: 3,
      limit: 2,
    })
    .set("Authorization", authorization);

  assert.equal(first.status, 200);
  assert.equal(second.status, 200);
  assert.equal(third.status, 200);

  assert.equal(first.body.data.requests.length, 2);
  assert.equal(second.body.data.requests.length, 2);
  assert.equal(third.body.data.requests.length, 1);

  assert.deepEqual(
    first.body.data.pagination,
    {
      page: 1,
      limit: 2,
      total: 5,
      totalPages: 3,
    }
  );

  const ids = [
    ...first.body.data.requests,
    ...second.body.data.requests,
    ...third.body.data.requests,
  ].map((item) => item.id);

  assert.equal(new Set(ids).size, 5);
});

test("rejects invalid pagination parameters", async () => {
  const { session } =
    await registerTestUser();

  for (const query of [
    { page: 0 },
    { limit: 51 },
    { limit: 0 },
    { page: 1.5 },
  ]) {
    const response = await request(app)
      .get("/api/requests")
      .query(query)
      .set(
        "Authorization",
        authHeader(session.accessToken)
      );

    assert.equal(response.status, 400);
  }
});

// PERSONAL REQUESTS

test("returns only the authenticated user's own requests", async () => {
  const first = await registerRequester();

  await registerRequester();

  await prisma.bloodRequest.update({
    where: {
      id: first.bloodRequest.id,
    },
    data: {
      status: "FULFILLED",
    },
  });

  const response = await request(app)
    .get("/api/requests/mine")
    .set(
      "Authorization",
      authHeader(first.session.accessToken)
    );

  assert.equal(response.status, 200);

  const data = response.body.data;

  assert.equal(data.requests.length, 1);
  assert.equal(data.pagination.total, 1);

  assert.equal(
    data.requests[0].id,
    first.bloodRequest.id
  );

  assert.equal(
    data.requests[0].status,
    "FULFILLED"
  );
});

// REQUEST DETAILS

test("allows another authenticated user to view an open request", async () => {
  const owner = await registerRequester();

  const viewer = await registerTestUser();

  const response = await request(app)
    .get(`/api/requests/${owner.bloodRequest.id}`)
    .set(
      "Authorization",
      authHeader(viewer.session.accessToken)
    );

  assert.equal(response.status, 200);

  assert.equal(
    response.body.data.id,
    owner.bloodRequest.id
  );

  assert.ok(
    !("passwordHash" in response.body.data.user)
  );

  assert.ok(
    !("email" in response.body.data.user)
  );
});

test("allows only the owner to retrieve a closed request", async () => {
  const owner = await registerRequester();

  const viewer = await registerTestUser();

  await prisma.bloodRequest.update({
    where: {
      id: owner.bloodRequest.id,
    },
    data: {
      status: "CANCELLED",
    },
  });

  const ownerResponse = await request(app)
    .get(`/api/requests/${owner.bloodRequest.id}`)
    .set(
      "Authorization",
      authHeader(owner.session.accessToken)
    );

  const viewerResponse = await request(app)
    .get(`/api/requests/${owner.bloodRequest.id}`)
    .set(
      "Authorization",
      authHeader(viewer.session.accessToken)
    );

  assert.equal(ownerResponse.status, 200);
  assert.equal(viewerResponse.status, 404);
});

test("returns 404 for a nonexistent request", async () => {
  const { session } =
    await registerTestUser();

  const response = await request(app)
    .get(`/api/requests/${randomUUID()}`)
    .set(
      "Authorization",
      authHeader(session.accessToken)
    );

  assert.equal(response.status, 404);
});

test("rejects an invalid request ID", async () => {
  const { session } =
    await registerTestUser();

  const response = await request(app)
    .get("/api/requests/invalid-id")
    .set(
      "Authorization",
      authHeader(session.accessToken)
    );

  assert.equal(response.status, 400);
});