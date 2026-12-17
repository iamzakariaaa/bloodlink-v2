import "../helpers/test-env.js";
import { test, before, beforeEach, after } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import { randomUUID } from "node:crypto";
import app from "../../src/app.js";
import { prisma, connectTestDatabase, resetTestDatabase, disconnectTestDatabase } from "../helpers/test-database.js";
import { createConversationScenario, createTestMessage, registerTestUser, authHeader } from "../helpers/fixtures.js";
import { conversationService } from "../../src/modules/conversation/conversation.service.js";
import { sendMessageSchema } from "../../src/modules/conversation/conversation.schema.js";

before(async () => { await connectTestDatabase(); });
beforeEach(async () => { await resetTestDatabase(); });
after(async () => {
  try { await resetTestDatabase(); }
  finally { await disconnectTestDatabase(); }
});


test("persists a message with the correct sender and conversation", async () => {
  const { donor, conversation } = await createConversationScenario();
  const clientMessageId = randomUUID();
  const result = await createTestMessage(donor.session.user.id, conversation.id, "Hello requester", clientMessageId);
  assert.equal(result.isNew, true);
  const stored = await prisma.message.findUniqueOrThrow({ where: { id: result.message.id } });
  assert.equal(stored.senderId, donor.session.user.id);
  assert.equal(stored.conversationId, conversation.id);
  assert.equal(stored.clientMessageId, clientMessageId);
  assert.equal(stored.content, "Hello requester");
  assert.equal(stored.readAt, null);
  assert.equal(await prisma.message.count(), 1);
});
test("retrying the same client message ID does not create duplicates", async () => {
  const { donor, conversation } = await createConversationScenario();
  const input = { conversationId: conversation.id, clientMessageId: randomUUID(), content: "Retryable message" };
  const first = await conversationService.sendMessage(donor.session.user.id, input);
  const second = await conversationService.sendMessage(donor.session.user.id, input);
  assert.equal(first.isNew, true); assert.equal(second.isNew, false);
  assert.equal(first.message.id, second.message.id);
  assert.equal(await prisma.message.count(), 1);
});
test("rejects reuse of a client message ID with different content", async () => {
  const { donor, conversation } = await createConversationScenario();
  const id = randomUUID();
  await createTestMessage(donor.session.user.id, conversation.id, "Original message", id);
  await assert.rejects(() => createTestMessage(donor.session.user.id, conversation.id, "Different message", id), /Client message ID has already been used/);
  assert.equal(await prisma.message.count(), 1);
  assert.equal((await prisma.message.findFirstOrThrow()).content, "Original message");
});
test("allows different senders to use the same client message ID", async () => {
  const { owner, donor, conversation } = await createConversationScenario();
  const id = randomUUID();
  const a = await createTestMessage(owner.session.user.id, conversation.id, "Message from requester", id);
  const b = await createTestMessage(donor.session.user.id, conversation.id, "Message from donor", id);
  assert.equal(a.isNew, true); assert.equal(b.isNew, true);
  assert.notEqual(a.message.id, b.message.id);
  assert.equal(await prisma.message.count(), 2);
});
test("prevents an outsider from sending messages", async () => {
  const { conversation } = await createConversationScenario();
  const outsider = await registerTestUser();
  await assert.rejects(() => createTestMessage(outsider.session.user.id, conversation.id, "Unauthorized message"), /Conversation not found/);
  assert.equal(await prisma.message.count(), 0);
});
test("concurrent retries persist only one message", async () => {
  const { donor, conversation } = await createConversationScenario();
  const id = randomUUID();
  const [a, b] = await Promise.all([
    createTestMessage(donor.session.user.id, conversation.id, "Concurrent message", id),
    createTestMessage(donor.session.user.id, conversation.id, "Concurrent message", id),
  ]);
  assert.equal(a.message.id, b.message.id);
  assert.equal(Number(a.isNew) + Number(b.isNew), 1);
  assert.equal(await prisma.message.count(), 1);
});
test("rejects malformed message payloads", () => {
  const valid = { conversationId: randomUUID(), clientMessageId: randomUUID(), content: "Valid message" };
  for (const fields of [{ conversationId: "invalid" }, { clientMessageId: "invalid" }, { content: "" }, { content: "   " }, { content: "x".repeat(2001) }, { content: 123 }, { senderId: randomUUID() }]) {
    assert.equal(sendMessageSchema.safeParse({ ...valid, ...fields }).success, false);
  }
});
test("trims message content before persistence", async () => {
  const { donor, conversation } = await createConversationScenario();
  const { message } = await createTestMessage(donor.session.user.id, conversation.id, "   Hello requester   ");
  assert.equal((await prisma.message.findUniqueOrThrow({ where: { id: message.id } })).content, "Hello requester");
});
