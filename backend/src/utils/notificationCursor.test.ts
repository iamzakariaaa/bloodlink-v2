import test from "node:test";
import assert from "node:assert/strict";

import { AppError } from "./AppError.js";

import {
  encodeNotificationCursor,
  decodeNotificationCursor,
} from "./notificationCursor.js";

const notification = {
  id: "550e8400-e29b-41d4-a716-446655440000",
  createdAt: new Date("2026-01-01T12:30:00.000Z"),
};

function encodeRaw(value: unknown): string {
  return Buffer.from(
    JSON.stringify(value),
    "utf8"
  ).toString("base64url");
}

function assertInvalidCursor(cursor: string): void {
  assert.throws(
    () => decodeNotificationCursor(cursor),
    (error: unknown) => {
      assert.ok(error instanceof AppError);

      assert.equal(error.statusCode, 400);

      assert.equal(
        error.message,
        "Invalid notification cursor"
      );

      return true;
    }
  );
}

test("encodes notification cursors", () => {
  const cursor =
    encodeNotificationCursor(notification);
  assert.equal(typeof cursor, "string");
  assert.ok(cursor.length > 0);
  assert.match(cursor, /^[A-Za-z0-9_-]+$/);
});

test("decodes a valid notification cursor", () => {
  const cursor =
    encodeNotificationCursor(notification);

  const decoded =
    decodeNotificationCursor(cursor);

  assert.deepEqual(decoded, {
    id: notification.id,
    createdAt: notification.createdAt.toISOString(),
  });
});

test("encoding is deterministic", () => {
  assert.equal(
    encodeNotificationCursor(notification),
    encodeNotificationCursor(notification)
  );
});

test("different notification IDs produce different cursors", () => {
  const first =
    encodeNotificationCursor(notification);

  const second = encodeNotificationCursor({
    ...notification,
    id: "550e8400-e29b-41d4-a716-446655440001",
  });

  assert.notEqual(first, second);
});

test("different timestamps produce different cursors", () => {
  const first =
    encodeNotificationCursor(notification);

  const second = encodeNotificationCursor({
    ...notification,
    createdAt: new Date("2026-01-02T12:30:00.000Z"),
  });

  assert.notEqual(first, second);
});

test("rejects an empty cursor", () => {
  assertInvalidCursor("");
});

test("rejects malformed cursor data", () => {
  assertInvalidCursor("invalid-cursor");
});

test("rejects encoded non-JSON data", () => {
  const cursor = Buffer.from(
    "not-json"
  ).toString("base64url");

  assertInvalidCursor(cursor);
});

test("rejects an invalid notification ID", () => {
  assertInvalidCursor(
    encodeRaw({
      id: "not-a-uuid",
      createdAt: notification.createdAt.toISOString(),
    })
  );
});

test("rejects an invalid timestamp", () => {
  assertInvalidCursor(
    encodeRaw({
      id: notification.id,
      createdAt: "invalid-date",
    })
  );
});

test("rejects a missing notification ID", () => {
  assertInvalidCursor(
    encodeRaw({
      createdAt: notification.createdAt.toISOString(),
    })
  );
});

test("rejects a missing timestamp", () => {
  assertInvalidCursor(
    encodeRaw({
      id: notification.id,
    })
  );
});

test("rejects a null cursor payload", () => {
  assertInvalidCursor(encodeRaw(null));
});