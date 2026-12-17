import "../helpers/test-env.js";
import { test, before, beforeEach, afterEach, after } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import request from "supertest";
import app from "../../src/app.js";
import { prisma, connectTestDatabase, resetTestDatabase, disconnectTestDatabase } from "../helpers/test-database.js";
import { registerTestUser, createConversationScenario, createDonationScenario, authHeader, changeDonationResponseStatus } from "../helpers/fixtures.js";
import { startTestSocketServer, connectTestSocket, socketAck, waitSocketEvent } from "../helpers/socket-fixture.js";
let server: Awaited<ReturnType<typeof startTestSocketServer>>;
before(async()=>{await connectTestDatabase(); server=await startTestSocketServer();});
beforeEach(resetTestDatabase);
afterEach(()=>{server?.disableDomainEvents(); server?.disconnectClients();});
after(async()=>{try{await server?.close(); await resetTestDatabase();}finally{await disconnectTestDatabase();}});

test("rejects missing and invalid socket tokens",async()=>{
  for(const token of [undefined,"invalid-token"]) {
    const socket=server.client(token);
    await assert.rejects(()=>connectTestSocket(socket));
    assert.equal(socket.connected,false);
  }
});
test("connects with a valid token and rejects a revoked session",async()=>{
  const {session}=await registerTestUser();
  const socket=await connectTestSocket(server.client(session.accessToken));
  assert.equal(socket.connected,true);
  socket.disconnect();
  const logout=await request(app).post("/api/auth/logout").set("Authorization",authHeader(session.accessToken));
  assert.equal(logout.status,200,logout.text);
  await assert.rejects(()=>connectTestSocket(server.client(session.accessToken)));
});
test("rejects unauthorized room joins and message sends",async()=>{
  const {conversation}=await createConversationScenario();
  const outsider=await registerTestUser();
  const socket=await connectTestSocket(server.client(outsider.session.accessToken));
  const join=await socketAck(socket,"conversation:join",conversation.id);
  assert.equal(join.success,false);
  const sent=await socketAck(socket,"message:send",{conversationId:conversation.id,clientMessageId:randomUUID(),content:"Unauthorized"});
  assert.equal(sent.success,false);
  assert.equal(await prisma.message.count(),0);
});
test("delivers a live message, acknowledges retry and persists read receipts",async()=>{
  const {owner,donor,conversation}=await createConversationScenario();
  const sender=await connectTestSocket(server.client(donor.session.accessToken));
  const receiver=await connectTestSocket(server.client(owner.session.accessToken));
  for(const socket of [sender,receiver]) assert.equal((await socketAck(socket,"conversation:join",conversation.id)).success,true);
  const payload={conversationId:conversation.id,clientMessageId:randomUUID(),content:"Live message"};
  const [ack,live]=await Promise.all([socketAck(sender,"message:send",payload),waitSocketEvent<{id:string;content:string;senderId:string}>(receiver,"message:new")]);
  assert.equal(ack.success,true);
  assert.equal(live.id,ack.data.id);
  assert.equal(live.content,payload.content);
  assert.equal(live.senderId,donor.session.user.id);
  const retry=await socketAck(sender,"message:send",payload);
  assert.equal(retry.success,true);
  assert.equal(retry.data.id,live.id);
  assert.equal(await prisma.message.count(),1);
  const [read,receipt]=await Promise.all([socketAck(receiver,"conversation:read",{conversationId:conversation.id,messageIds:[live.id]}),waitSocketEvent<{messages:{id:string}[]}>(sender,"message:read")]);
  assert.equal(read.success,true);
  assert.ok(receipt.messages.some(m=>m.id===live.id));
  assert.ok((await prisma.message.findUniqueOrThrow({where:{id:live.id}})).readAt);
});
test("recovers messages from REST history after reconnecting",async()=>{
  const {owner,donor,conversation}=await createConversationScenario();
  const receiver=await connectTestSocket(server.client(owner.session.accessToken));
  assert.equal((await socketAck(receiver,"conversation:join",conversation.id)).success,true);
  const historyPath=`/api/conversations/${conversation.id}/messages`;
  const auth=authHeader(owner.session.accessToken);
  const initial=await request(app).get(historyPath).set("Authorization",auth);
  assert.equal(initial.status,200);
  const cursor=initial.body.data.pagination.syncCursor;
  assert.ok(cursor);
  receiver.disconnect();
  const sender=await connectTestSocket(server.client(donor.session.accessToken));
  assert.equal((await socketAck(sender,"conversation:join",conversation.id)).success,true);
  const sent=await socketAck(sender,"message:send",{conversationId:conversation.id,clientMessageId:randomUUID(),content:"Offline message"});
  assert.equal(sent.success,true);
  await connectTestSocket(receiver);
  assert.equal((await socketAck(receiver,"conversation:join",conversation.id)).success,true);
  const recovered=await request(app).get(historyPath).query({direction:"newer",cursor}).set("Authorization",auth);
  assert.equal(recovered.status,200,recovered.text);
  assert.deepEqual(recovered.body.data.messages.map((m:{id:string})=>m.id),[sent.data.id]);
});
test("delivers acceptance notification to the donor and updates read state",async()=>{
  const {owner,donor,donationResponse}=await createDonationScenario();
  const socket=await connectTestSocket(server.client(donor.session.accessToken));
  server.enableDomainEvents();
  const [accepted,event]=await Promise.all([changeDonationResponseStatus(owner.session.accessToken,donationResponse.id,"ACCEPTED"),waitSocketEvent<{notificationId:string}>(socket,"notification:new")]);
  assert.equal(accepted.status,200,accepted.text);
  const n=await prisma.notification.findUniqueOrThrow({where:{id:event.notificationId}});
  assert.equal(n.userId,donor.session.user.id);
  assert.equal(n.type,"DONATION_RESPONSE_ACCEPTED");
  const [read]=await Promise.all([request(app).patch(`/api/notifications/${n.id}/read`).set("Authorization",authHeader(donor.session.accessToken)),waitSocketEvent(socket,"notification:updated")]);
  assert.equal(read.status,200,read.text);
  assert.ok((await prisma.notification.findUniqueOrThrow({where:{id:n.id}})).readAt);
});
