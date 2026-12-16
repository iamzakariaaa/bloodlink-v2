import test from "node:test";
import assert from "node:assert/strict";

import jwt from "jsonwebtoken";
import { randomUUID } from "node:crypto";

// Use an isolated secret for testing.
process.env.JWT_SECRET = "a".repeat(128);

const {
  generateAccessToken,
  verifyAccessToken,
  generateRefreshToken,
  hashToken,
  getRefreshTokenExpiry,
} = await import("./token.js");

test("generates and verifies a valid access token", () => {
  const userId = randomUUID();
  const sessionId = randomUUID();
  const token = generateAccessToken(
    userId,
    sessionId
  );
  const payload = verifyAccessToken(token);
  assert.deepEqual(payload, {
    userId,
    sessionId,
  });
});

test("rejects malformed access tokens", () => {
  assert.throws(
    () => verifyAccessToken("invalid-token"),
    /Invalid or expired access token/
  );
});

test("rejects tokens signed with another secret", () => {
  const token = jwt.sign(
    {
      sessionId: randomUUID(),
    },
    "b".repeat(128),
    {
      subject: randomUUID(),
      algorithm: "HS256",
      expiresIn: "15m",
      issuer: "bloodlink-api",
      audience: "bloodlink-mobile",
    }
  );

  assert.throws(
    () => verifyAccessToken(token),
    /Invalid or expired access token/
  );
});

test("rejects expired access tokens", () => {
  const token = jwt.sign(
    {
      sessionId: randomUUID(),
    },
    process.env.JWT_SECRET!,
    {
      subject: randomUUID(),
      algorithm: "HS256",
      expiresIn: -60,
      issuer: "bloodlink-api",
      audience: "bloodlink-mobile",
    }
  );

  assert.throws(
    () => verifyAccessToken(token),
    /Invalid or expired access token/
  );
});

test("rejects tokens with an invalid audience", () => {
  const token = jwt.sign(
    {
      sessionId: randomUUID(),
    },
    process.env.JWT_SECRET!,
    {
      subject: randomUUID(),
      algorithm: "HS256",
      expiresIn: "15m",
      issuer: "bloodlink-api",
      audience: "another-application",
    }
  );

  assert.throws(
    () => verifyAccessToken(token),
    /Invalid or expired access token/
  );
});

test("generates refresh tokens in the expected format", () => {
  const token = generateRefreshToken();
  assert.match(token, /^[a-f0-9]{128}$/);
});

test("generates distinct refresh tokens", () => {
  const firstToken = generateRefreshToken();
  const secondToken = generateRefreshToken();
  assert.notEqual(firstToken, secondToken);
});

test("hashToken produces a SHA-256 hexadecimal hash", () => {
  const token = generateRefreshToken();
  const hash = hashToken(token);
  assert.match(hash, /^[a-f0-9]{64}$/);
  assert.notEqual(hash, token);
});

test("hashToken is deterministic", () => {
  const token = generateRefreshToken();

  assert.equal(
    hashToken(token),
    hashToken(token)
  );
});

test("different tokens produce different hashes", () => {
  const firstToken = generateRefreshToken();
  const secondToken = generateRefreshToken();
  assert.notEqual(
    hashToken(firstToken),
    hashToken(secondToken)
  );
});

test("refresh token expiration is approximately 30 days", () => {
  const duration = 30 * 24 * 60 * 60 * 1000;
  const before = Date.now();
  const expiry = getRefreshTokenExpiry().getTime();
  const after = Date.now();
  assert.ok(expiry >= before + duration);
  assert.ok(expiry <= after + duration);
});