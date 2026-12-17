import "../helpers/test-env.js";
import { test, before, beforeEach, after } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import app from "../../src/app.js";
import { prisma, connectTestDatabase, resetTestDatabase, disconnectTestDatabase } from "../helpers/test-database.js";
import { createConversationScenario, createTestMessage, registerTestUser, changeDonationResponseStatus, authHeader } from "../helpers/fixtures.js";
import { conversationService } from "../../src/modules/conversation/conversation.service.js";

before(async () => { await connectTestDatabase(); });
beforeEach(async () => { await resetTestDatabase(); });
after(async () => {
  try { await resetTestDatabase(); }
  finally { await disconnectTestDatabase(); }
});

function history(id: string, token: string) {
  return request(app).get(`/api/conversations/${id}/messages`).set("Authorization", authHeader(token));
}

function unread(token: string) {
  return request(app).get("/api/conversations/unread-count").set("Authorization", authHeader(token));
}
test("marks received messages as read and updates unread counts", async () => {
  const { owner, donor, conversation } = await createConversationScenario();
  const { message } = await createTestMessage(donor.session.user.id, conversation.id);
  const a = await unread(owner.session.accessToken);
  assert.equal(a.status, 200); assert.equal(a.body.data.unreadCount, 1);
  const result = await conversationService.markAsRead(conversation.id, owner.session.user.id, [message.id]);
  assert.equal(result.messages.length, 1); assert.equal(result.readBy, owner.session.user.id);
  assert.ok((await prisma.message.findUniqueOrThrow({ where: { id: message.id } })).readAt);
  const b = await unread(owner.session.accessToken);
  assert.equal(b.status, 200); assert.equal(b.body.data.unreadCount, 0);
});
test("prevents senders from marking their own messages as read", async () => {
  const { donor, conversation } = await createConversationScenario();
  const { message } = await createTestMessage(donor.session.user.id, conversation.id);
  const result = await conversationService.markAsRead(conversation.id, donor.session.user.id, [message.id]);
  assert.equal(result.messages.length, 0);
  assert.equal((await prisma.message.findUniqueOrThrow({ where: { id: message.id } })).readAt, null);
});
test("repeated read receipts preserve the original read timestamp", async () => {
  const { owner, donor, conversation } = await createConversationScenario();
  const { message } = await createTestMessage(donor.session.user.id, conversation.id);
  const a = await conversationService.markAsRead(conversation.id, owner.session.user.id, [message.id]);
  assert.equal(a.messages.length, 1); assert.ok(a.messages[0]!.readAt);
  const b = await conversationService.markAsRead(conversation.id, owner.session.user.id, [message.id]);
  assert.equal(b.messages.length, 0);
  assert.equal((await prisma.message.findUniqueOrThrow({ where: { id: message.id } })).readAt?.getTime(), a.messages[0]!.readAt?.getTime());
});
test("prevents outsiders from marking messages as read", async () => {
  const { donor, conversation } = await createConversationScenario();
  const outsider = await registerTestUser();
  const { message } = await createTestMessage(donor.session.user.id, conversation.id);
  await assert.rejects(() => conversationService.markAsRead(conversation.id, outsider.session.user.id, [message.id]), /Conversation not found/);
  assert.equal((await prisma.message.findUniqueOrThrow({ where: { id: message.id } })).readAt, null);
});
test("makes conversations read-only after request fulfillment", async () => {
  const { owner, donor, conversation } = await createConversationScenario();
  const { message } = await createTestMessage(donor.session.user.id, conversation.id, "Historical message");
  const res = await request(app).patch(`/api/requests/${owner.bloodRequest.id}/status`).set("Authorization", authHeader(owner.session.accessToken)).send({ status: "FULFILLED" });
  assert.equal(res.status, 200);
  await assert.rejects(() => createTestMessage(donor.session.user.id, conversation.id, "New message after fulfillment"), /This conversation is read-only/);
  const h = await history(conversation.id, owner.session.accessToken);
  assert.equal(h.status, 200); assert.equal(h.body.data.canSendMessages, false);
  assert.equal(h.body.data.messages.length, 1); assert.equal(h.body.data.messages[0].id, message.id);
  assert.equal(await prisma.message.count(), 1);
});
test("makes conversations read-only after donor withdrawal", async () => {
  const { owner, donor, conversation, donationResponse } = await createConversationScenario();
  assert.equal((await changeDonationResponseStatus(donor.session.accessToken, donationResponse.id, "WITHDRAWN")).status, 200);
  await assert.rejects(() => createTestMessage(owner.session.user.id, conversation.id), /This conversation is read-only/);
  const h = await history(conversation.id, owner.session.accessToken);
  assert.equal(h.status, 200); assert.equal(h.body.data.canSendMessages, false);
  assert.equal(await prisma.message.count(), 0);
});
test("makes conversations read-only when the request deadline passes", async () => {
  const { owner, conversation } = await createConversationScenario();
  await prisma.bloodRequest.update({ where: { id: owner.bloodRequest.id }, data: { neededBy: new Date(Date.now() - 1000) } });
  await assert.rejects(() => createTestMessage(owner.session.user.id, conversation.id), /This conversation is read-only/);
  const h = await history(conversation.id, owner.session.accessToken);
  assert.equal(h.status, 200); assert.equal(h.body.data.canSendMessages, false);
  assert.equal(await prisma.message.count(), 0);
});
