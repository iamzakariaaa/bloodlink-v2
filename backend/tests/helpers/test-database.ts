import "./test-env.js";

import assert from "node:assert/strict";
import { prisma } from "../../src/config/database.js";

interface DatabaseIdentity {
  database: string;
  username: string;
}

export async function assertTestDatabase(): Promise<void> {
  const rows = await prisma.$queryRaw<DatabaseIdentity[]>`
    SELECT
      current_database() AS database,
      current_user AS username
  `;

  const identity = rows[0];

  assert.ok(identity);

  assert.equal(
    identity.database,
    "bloodlink_test",
    "Connected to an unsafe database"
  );

  assert.equal(
    identity.username,
    "bloodlink_test_user",
    "Connected using an unexpected database user"
  );
}

export async function connectTestDatabase(): Promise<void> {
  await prisma.$connect();

  try {
    await assertTestDatabase();
  } catch (error) {
    await prisma.$disconnect();

    throw error;
  }
}

export async function resetTestDatabase(): Promise<void> {
  await assertTestDatabase();

  await prisma.user.deleteMany();
}

export async function disconnectTestDatabase(): Promise<void> {
  await prisma.$disconnect();
}

export { prisma };