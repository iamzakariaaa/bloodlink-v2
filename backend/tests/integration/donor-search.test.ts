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

test("returns compatible and available donors only", async () => {
  const viewer = await registerTestUser();

  const exact = await registerTestDonor({
    bloodGroup: "A_POSITIVE",
  });

  const compatible = await registerTestDonor(
    {
      bloodGroup: "O_NEGATIVE",
    },
    {
      phone: "+212600000002",
    }
  );

  await registerTestDonor(
    {
      bloodGroup: "B_POSITIVE",
    },
    {
      phone: "+212600000003",
    }
  );

  await registerTestDonor(
    {
      bloodGroup: "A_POSITIVE",
      isAvailable: false,
    },
    {
      phone: "+212600000004",
    }
  );

  const response = await request(app)
    .get("/api/donors/search")
    .query({
      bloodGroup: "A_POSITIVE",
    })
    .set(
      "Authorization",
      authHeader(viewer.session.accessToken)
    );

  assert.equal(response.status, 200);

  const data = response.body.data;

  assert.equal(data.donors.length, 2);
  assert.equal(data.metadata.totalMatched, 2);

  assert.deepEqual(
    data.donors.map(
      (donor: { id: string }) => donor.id
    ),
    [
      exact.donorProfile.id,
      compatible.donorProfile.id,
    ]
  );

  assert.equal(
    data.donors[0].matchType,
    "EXACT"
  );

  assert.equal(
    data.donors[1].matchType,
    "COMPATIBLE"
  );

  for (const donor of data.donors) {
    assert.ok(!("email" in donor));
    assert.ok(!("phone" in donor));
    assert.ok(!("passwordHash" in donor));
  }
});

test("excludes the authenticated donor from search results", async () => {
  const viewer = await registerTestDonor({
    bloodGroup: "A_POSITIVE",
  });

  const other = await registerTestDonor(
    {
      bloodGroup: "A_POSITIVE",
    },
    {
      phone: "+212600000002",
    }
  );

  const response = await request(app)
    .get("/api/donors/search")
    .query({
      bloodGroup: "A_POSITIVE",
    })
    .set(
      "Authorization",
      authHeader(viewer.session.accessToken)
    );

  assert.equal(response.status, 200);

  assert.equal(
    response.body.data.donors.length,
    1
  );

  assert.equal(
    response.body.data.donors[0].id,
    other.donorProfile.id
  );
});

test("filters donors by city case-insensitively", async () => {
  const viewer = await registerTestUser();

  const fesDonor = await registerTestDonor(
    {},
    {
      city: "Fes",
    }
  );

  await registerTestDonor(
    {},
    {
      city: "Rabat",
      phone: "+212600000002",
    }
  );

  const response = await request(app)
    .get("/api/donors/search")
    .query({
      bloodGroup: "A_POSITIVE",
      city: "fES",
    })
    .set(
      "Authorization",
      authHeader(viewer.session.accessToken)
    );

  assert.equal(response.status, 200);

  assert.equal(
    response.body.data.donors.length,
    1
  );

  assert.equal(
    response.body.data.donors[0].id,
    fesDonor.donorProfile.id
  );
});

test("respects the result limit while preserving totalMatched", async () => {
  const viewer = await registerTestUser();

  await registerTestDonor({
    bloodGroup: "O_NEGATIVE",
  });

  const exact = await registerTestDonor(
    {
      bloodGroup: "A_POSITIVE",
    },
    {
      phone: "+212600000002",
    }
  );

  const response = await request(app)
    .get("/api/donors/search")
    .query({
      bloodGroup: "A_POSITIVE",
      limit: 1,
    })
    .set(
      "Authorization",
      authHeader(viewer.session.accessToken)
    );

  assert.equal(response.status, 200);

  const data = response.body.data;

  assert.equal(data.donors.length, 1);
  assert.equal(data.metadata.totalMatched, 2);
  assert.equal(data.metadata.returned, 1);
  assert.equal(data.metadata.limit, 1);

  assert.equal(
    data.donors[0].id,
    exact.donorProfile.id
  );
});

test("returns an empty result when no eligible donors exist", async () => {
  const viewer = await registerTestUser();

  const response = await request(app)
    .get("/api/donors/search")
    .query({
      bloodGroup: "AB_POSITIVE",
    })
    .set(
      "Authorization",
      authHeader(viewer.session.accessToken)
    );

  assert.equal(response.status, 200);

  assert.deepEqual(
    response.body.data.donors,
    []
  );

  assert.equal(
    response.body.data.metadata.totalMatched,
    0
  );
});

test("rejects invalid donor search parameters", async () => {
  const viewer = await registerTestUser();

  for (const query of [
    {},
    { bloodGroup: "INVALID" },
    { bloodGroup: "A_POSITIVE", limit: 0 },
    { bloodGroup: "A_POSITIVE", limit: 51 },
    { bloodGroup: "A_POSITIVE", city: "F" },
  ]) {
    const response = await request(app)
      .get("/api/donors/search")
      .query(query)
      .set(
        "Authorization",
        authHeader(viewer.session.accessToken)
      );

    assert.equal(response.status, 400);
  }
});

test("rejects unauthenticated donor searches", async () => {
  const response = await request(app)
    .get("/api/donors/search")
    .query({
      bloodGroup: "A_POSITIVE",
    });

  assert.equal(response.status, 401);
});