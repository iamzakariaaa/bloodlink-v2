import test from "node:test";
import assert from "node:assert/strict";

import {
  SlidingWindowRateLimiter,
} from "./SlidingWindowRateLimiter.js";

function createTestLimiter(
  maxRequests = 3,
  windowMs = 1000
) {
  let now = 0;

  const limiter = new SlidingWindowRateLimiter(
    maxRequests,
    windowMs,
    () => now
  );

  return {
    limiter,

    advance(milliseconds: number) {
      now += milliseconds;
    },
  };
}

test("allows the first request", () => {
  const { limiter } = createTestLimiter();

  assert.deepEqual(
    limiter.consume("user-a"),
    {
      allowed: true,
      remaining: 2,
      retryAfterMs: 0,
    }
  );
});

test("decreases remaining requests", () => {
  const { limiter } = createTestLimiter();

  assert.equal(
    limiter.consume("user-a").remaining,
    2
  );

  assert.equal(
    limiter.consume("user-a").remaining,
    1
  );

  assert.equal(
    limiter.consume("user-a").remaining,
    0
  );
});

test("rejects requests exceeding the limit", () => {
  const { limiter } = createTestLimiter();

  limiter.consume("user-a");
  limiter.consume("user-a");
  limiter.consume("user-a");

  assert.deepEqual(
    limiter.consume("user-a"),
    {
      allowed: false,
      remaining: 0,
      retryAfterMs: 1000,
    }
  );
});

test("calculates the correct retry delay", () => {
  const { limiter, advance } =
    createTestLimiter();

  limiter.consume("user-a");
  limiter.consume("user-a");
  limiter.consume("user-a");

  advance(400);

  const result = limiter.consume("user-a");

  assert.equal(result.allowed, false);
  assert.equal(result.retryAfterMs, 600);
});

test("rejects requests immediately before expiration", () => {
  const { limiter, advance } =
    createTestLimiter(1, 1000);

  limiter.consume("user-a");

  advance(999);

  assert.deepEqual(
    limiter.consume("user-a"),
    {
      allowed: false,
      remaining: 0,
      retryAfterMs: 1,
    }
  );
});

test("allows requests at the exact expiration boundary", () => {
  const { limiter, advance } =
    createTestLimiter(1, 1000);

  limiter.consume("user-a");

  advance(1000);

  assert.deepEqual(
    limiter.consume("user-a"),
    {
      allowed: true,
      remaining: 0,
      retryAfterMs: 0,
    }
  );
});

test("expires requests individually in a sliding window", () => {
  const { limiter, advance } =
    createTestLimiter(3, 1000);

  limiter.consume("user-a"); // t = 0

  advance(300);

  limiter.consume("user-a"); // t = 300

  advance(300);

  limiter.consume("user-a"); // t = 600

  advance(400); // t = 1000

  // Only the first request has expired.
  assert.equal(
    limiter.consume("user-a").allowed,
    true
  );

  const rejected = limiter.consume("user-a");

  assert.equal(rejected.allowed, false);
  assert.equal(rejected.retryAfterMs, 300);
});

test("tracks different users independently", () => {
  const { limiter } =
    createTestLimiter(1, 1000);

  assert.equal(
    limiter.consume("user-a").allowed,
    true
  );

  assert.equal(
    limiter.consume("user-a").allowed,
    false
  );

  assert.equal(
    limiter.consume("user-b").allowed,
    true
  );
});

test("rejected requests do not extend the rate limit window", () => {
  const { limiter, advance } =
    createTestLimiter(1, 1000);

  limiter.consume("user-a");

  advance(500);

  assert.equal(
    limiter.consume("user-a").allowed,
    false
  );

  advance(500);

  assert.equal(
    limiter.consume("user-a").allowed,
    true
  );
});

test("cleanup removes expired user queues", () => {
  const { limiter, advance } =
    createTestLimiter();

  limiter.consume("user-a");
  limiter.consume("user-b");

  assert.equal(limiter.trackedUsers, 2);

  advance(1000);

  limiter.cleanup();

  assert.equal(limiter.trackedUsers, 0);
});

test("cleanup preserves active user queues", () => {
  const { limiter, advance } =
    createTestLimiter();

  limiter.consume("user-a");

  advance(500);

  limiter.consume("user-b");

  advance(500);

  limiter.cleanup();

  assert.equal(limiter.trackedUsers, 1);

  assert.equal(
    limiter.consume("user-b").remaining,
    1
  );

  assert.equal(
    limiter.consume("user-a").remaining,
    2
  );
});

test("cleanup is safe when no users are tracked", () => {
  const { limiter } = createTestLimiter();

  limiter.cleanup();

  assert.equal(limiter.trackedUsers, 0);
});

test("rounds fractional retry delays upward", () => {
  const { limiter, advance } =
    createTestLimiter(1, 1000);

  limiter.consume("user-a");

  advance(999.5);

  const result = limiter.consume("user-a");

  assert.equal(result.allowed, false);
  assert.equal(result.retryAfterMs, 1);
});

test("maintains correct behavior across repeated windows", () => {
  const { limiter, advance } =
    createTestLimiter(3, 1000);

  for (let cycle = 0; cycle < 20; cycle++) {
    for (let request = 0; request < 3; request++) {
      assert.equal(
        limiter.consume("user-a").allowed,
        true
      );
    }

    assert.equal(
      limiter.consume("user-a").allowed,
      false
    );

    advance(1000);
  }
});

// INVALID CONFIGURATION

for (const limit of [0, -1, 1.5, NaN, Infinity]) {
  test(`rejects invalid request limit: ${limit}`, () => {
    assert.throws(
      () => new SlidingWindowRateLimiter(limit, 1000),
      /Invalid rate limiter configuration/
    );
  });
}

for (const window of [0, -1, NaN, Infinity]) {
  test(`rejects invalid window duration: ${window}`, () => {
    assert.throws(
      () => new SlidingWindowRateLimiter(3, window),
      /Invalid rate limiter configuration/
    );
  });
}