import test from "node:test";
import assert from "node:assert/strict";

import {
  hashPassword,
  verifyPassword,
} from "./password.js";

const PASSWORD = "BloodLinkSecurePassword123!";

test("hashPassword does not store plaintext passwords", async () => {
  const hash = await hashPassword(PASSWORD);

  assert.notEqual(hash, PASSWORD);
  assert.ok(!hash.includes(PASSWORD));
});

test("hashPassword generates different hashes for the same password", async () => {
  const firstHash = await hashPassword(PASSWORD);
  const secondHash = await hashPassword(PASSWORD);
  assert.notEqual(firstHash, secondHash);
});

test("verifyPassword accepts the correct password", async () => {
  const hash = await hashPassword(PASSWORD);
  const result = await verifyPassword(PASSWORD, hash);
  assert.equal(result, true);
});

test("verifyPassword rejects an incorrect password", async () => {
  const hash = await hashPassword(PASSWORD);
  const result = await verifyPassword(
    "IncorrectPassword123!",
    hash
  );
  assert.equal(result, false);
});

test("verifyPassword rejects an empty stored hash", async () => {
  const result = await verifyPassword(PASSWORD, "");
  assert.equal(result, false);
});

test("verifyPassword rejects an invalid stored hash", async () => {
  const result = await verifyPassword(
    PASSWORD,
    "invalid-hash"
  );
  assert.equal(result, false);
});

test("hashPassword produces the expected storage format", async () => {
  const hash = await hashPassword(PASSWORD);
  assert.match(
    hash,
    /^[a-f0-9]{32}:[a-f0-9]{128}$/
  );
});