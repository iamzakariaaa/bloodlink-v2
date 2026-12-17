import "../helpers/test-env.js";
import { test, before, beforeEach, after } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import app from "../../src/app.js";
import { prisma, connectTestDatabase, resetTestDatabase, disconnectTestDatabase } from "../helpers/test-database.js";
import { createConversationScenario, createTestMessage, authHeader } from "../helpers/fixtures.js";

before(async () => { await connectTestDatabase(); });
beforeEach(async () => { await resetTestDatabase(); });
after(async () => {
  try { await resetTestDatabase(); }
  finally { await disconnectTestDatabase(); }
});

function history(id: string, token: string) {
  return request(app).get(`/api/conversations/${id}/messages`).set("Authorization", authHeader(token));
}

test("retrieves older messages without duplicates or missing records", async () => {
  const { owner, donor, conversation } = await createConversationScenario();
  const base = Date.now() - 60000;
  const expectedIds: string[] = [];
  for (let i = 0; i < 5; i++) {
    const { message } = await createTestMessage(donor.session.user.id, conversation.id, `Message ${i + 1}`);
    await prisma.message.update({ where: { id: message.id }, data: { createdAt: new Date(base + i * 1000) } });
    expectedIds.push(message.id);
  }
  const get = () => history(conversation.id, owner.session.accessToken);
  const a = await get().query({ limit: 2 });
  assert.equal(a.status, 200); assert.equal(a.body.data.pagination.hasMore, true);
  const b = await get().query({ limit: 2, cursor: a.body.data.pagination.nextCursor });
  assert.equal(b.status, 200);
  const c = await get().query({ limit: 2, cursor: b.body.data.pagination.nextCursor });
  assert.equal(c.status, 200);
  assert.equal(a.body.data.messages.length, 2); assert.equal(b.body.data.messages.length, 2); assert.equal(c.body.data.messages.length, 1);
  assert.equal(c.body.data.pagination.hasMore, false); assert.equal(c.body.data.pagination.nextCursor, null);
  const ids = [a, b, c].flatMap(res => res.body.data.messages.map((item: { id: string }) => item.id));
  assert.deepEqual(ids, expectedIds.reverse()); assert.equal(new Set(ids).size, 5);
});
test("uses message IDs to resolve identical timestamps", async () => {
  const { owner, donor, conversation } = await createConversationScenario();
  const timestamp = new Date(Date.now() - 60000);
  const ids: string[] = [];
  for (let i = 0; i < 3; i++) {
    const { message } = await createTestMessage(donor.session.user.id, conversation.id, `Message ${i}`);
    ids.push(message.id);
    await prisma.message.update({ where: { id: message.id }, data: { createdAt: timestamp } });
  }
  const get = () => history(conversation.id, owner.session.accessToken);
  const a = await get().query({ limit: 2 }); assert.equal(a.status, 200);
  const b = await get().query({ limit: 2, cursor: a.body.data.pagination.nextCursor }); assert.equal(b.status, 200);
  const received = [a, b].flatMap(res => res.body.data.messages.map((item: { id: string }) => item.id));
  assert.deepEqual(received, ids.sort().reverse());
});
test("synchronizes messages arriving after the previous checkpoint", async () => {
  const { owner, donor, conversation } = await createConversationScenario();
  const initial = await createTestMessage(donor.session.user.id, conversation.id, "Initial message");
  await prisma.message.update({ where: { id: initial.message.id }, data: { createdAt: new Date(Date.now() - 60000) } });
  const get = () => history(conversation.id, owner.session.accessToken);
  const first = await get(); assert.equal(first.status, 200);
  const checkpoint = first.body.data.pagination.syncCursor; assert.ok(checkpoint);
  const latest = await createTestMessage(donor.session.user.id, conversation.id, "New message after checkpoint");
  const res = await get().query({ direction: "newer", cursor: checkpoint });
  assert.equal(res.status, 200); assert.equal(res.body.data.messages.length, 1);
  assert.equal(res.body.data.messages[0].id, latest.message.id);
});
test("rejects invalid cursors and invalid pagination parameters", async () => {
  const { owner, conversation } = await createConversationScenario();
  for (const query of [{ cursor: "invalid-cursor" }, { limit: 0 }, { limit: 51 }, { direction: "invalid" }, { direction: "newer" }]) {
    assert.equal((await history(conversation.id, owner.session.accessToken).query(query)).status, 400);
  }
});
