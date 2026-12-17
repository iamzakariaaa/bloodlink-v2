import "../helpers/test-env.js";
import { test, before, beforeEach, after } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import app from "../../src/app.js";
import { connectTestDatabase, resetTestDatabase, disconnectTestDatabase } from "../helpers/test-database.js";
import { createConversationScenario, createTestMessage, registerTestUser, authHeader } from "../helpers/fixtures.js";

before(async () => { await connectTestDatabase(); });
beforeEach(async () => { await resetTestDatabase(); });
after(async () => {
  try { await resetTestDatabase(); }
  finally { await disconnectTestDatabase(); }
});

function history(id: string, token: string) {
  return request(app).get(`/api/conversations/${id}/messages`).set("Authorization", authHeader(token));
}
function conversations(token: string) {
  return request(app).get("/api/conversations").set("Authorization", authHeader(token));
}

test("returns conversations for both participants", async () => {
  const { owner, donor, conversation } = await createConversationScenario();
  for (const participant of [owner, donor]) {
    const res = await conversations(participant.session.accessToken);
    assert.equal(res.status, 200);
    const data = res.body.data;
    assert.equal(data.conversations.length, 1);
    assert.equal(data.conversations[0].id, conversation.id);
    assert.equal(data.conversations[0].lastMessage, null);
    assert.equal(data.conversations[0].unreadCount, 0);
    assert.equal(data.pagination.total, 1);
  }
});
test("does not expose conversations to unrelated users", async () => {
  await createConversationScenario();
  const outsider = await registerTestUser();
  const res = await conversations(outsider.session.accessToken);
  assert.equal(res.status, 200);
  assert.deepEqual(res.body.data.conversations, []);
  assert.equal(res.body.data.pagination.total, 0);
});
test("returns the latest message and participant-specific unread count", async () => {
  const { owner, donor, conversation } = await createConversationScenario();
  const { message } = await createTestMessage(donor.session.user.id, conversation.id, "Hello, I can donate.");
  const a = await conversations(owner.session.accessToken);
  const b = await conversations(donor.session.accessToken);
  assert.equal(a.status, 200); assert.equal(b.status, 200);
  assert.equal(a.body.data.conversations[0].lastMessage.id, message.id);
  assert.equal(a.body.data.conversations[0].unreadCount, 1);
  assert.equal(b.body.data.conversations[0].unreadCount, 0);
});
test("allows both participants to retrieve message history", async () => {
  const { owner, donor, conversation } = await createConversationScenario();
  const { message } = await createTestMessage(donor.session.user.id, conversation.id);
  for (const participant of [owner, donor]) {
    const res = await history(conversation.id, participant.session.accessToken);
    assert.equal(res.status, 200);
    const data = res.body.data;
    assert.equal(data.canSendMessages, true);
    assert.equal(data.messages.length, 1);
    assert.equal(data.messages[0].id, message.id);
    assert.equal(data.messages[0].senderId, donor.session.user.id);
    assert.ok(!("passwordHash" in data.messages[0].sender));
    assert.ok(!("email" in data.messages[0].sender));
  }
});
test("prevents outsiders from retrieving message history", async () => {
  const { conversation } = await createConversationScenario();
  const outsider = await registerTestUser();
  assert.equal((await history(conversation.id, outsider.session.accessToken)).status, 404);
});
test("returns an empty message history with a synchronization cursor", async () => {
  const { owner, conversation } = await createConversationScenario();
  const res = await history(conversation.id, owner.session.accessToken);
  assert.equal(res.status, 200);
  const data = res.body.data;
  assert.deepEqual(data.messages, []);
  assert.equal(data.canSendMessages, true);
  assert.equal(data.pagination.hasMore, false);
  assert.equal(data.pagination.nextCursor, null);
  assert.ok(data.pagination.syncCursor);
});
test("rejects invalid conversation query parameters", async () => {
  const { session } = await registerTestUser();
  for (const query of [{ page: 0 }, { limit: 51 }, { page: 10001 }, { unexpected: "value" }]) {
    assert.equal((await conversations(session.accessToken).query(query)).status, 400);
  }
});
test("rejects unauthenticated conversation requests", async () => {
  for (const path of ["/api/conversations", "/api/conversations/unread-count", "/api/conversations/invalid-id/messages"]) {
    assert.equal((await request(app).get(path)).status, 401);
  }
});
