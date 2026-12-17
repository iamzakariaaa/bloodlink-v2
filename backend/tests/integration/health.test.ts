import "../helpers/test-env.js";

import {
  test,
  before,
  after,
} from "node:test";

import assert from "node:assert/strict";
import request from "supertest";

import app from "../../src/app.js";

import {
  prisma,
  connectTestDatabase,
  disconnectTestDatabase,
} from "../helpers/test-database.js";

before(async () => {
  await connectTestDatabase();
});

after(async () => {
  await disconnectTestDatabase();
});

test("GET /api/health returns a successful response", async () => {
  const response = await request(app)
    .get("/api/health");

  assert.equal(response.status, 200);

  assert.deepEqual(response.body, {
    status: "ok",
    message: "BloodLink API is running",
  });
});

test("test database is accessible", async () => {
  const rows = await prisma.$queryRaw<
    { result: number }[]
  >`
    SELECT 1 AS result
  `;

  assert.equal(rows[0]?.result, 1);
});

test("PostGIS is available in the test database", async () => {
  const rows = await prisma.$queryRaw<
    { version: string }[]
  >`
    SELECT PostGIS_Version() AS version
  `;

  assert.ok(rows[0]?.version);
});

test("database migrations created the users table", async () => {
  const count = await prisma.user.count();

  assert.equal(typeof count, "number");
});

test("unknown API routes return 404", async () => {
  const response = await request(app)
    .get("/api/non-existent-route");

  assert.equal(response.status, 404);

  assert.equal(response.body.success, false);
});