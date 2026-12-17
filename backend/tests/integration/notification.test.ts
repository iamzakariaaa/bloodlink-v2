import "../helpers/test-env.js";
import { test, before, beforeEach, after } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import app from "../../src/app.js";
import { prisma, connectTestDatabase, resetTestDatabase, disconnectTestDatabase } from "../helpers/test-database.js";
import { registerTestUser, registerTestDonor, seedTestNotification, setTestNearbyAlerts, authHeader } from "../helpers/fixtures.js";
before(connectTestDatabase);
beforeEach(resetTestDatabase);
after(async () => { try { await resetTestDatabase(); } finally { await disconnectTestDatabase(); } });
const path = "/api/notifications";
const get = (token: string, suffix = "") => request(app).get(path + suffix).set("Authorization", authHeader(token));
const patch = (token: string, suffix: string) => request(app).patch(path + suffix).set("Authorization", authHeader(token));

test("lists only the authenticated user's notifications", async () => {
  const a = await registerTestUser(), b = await registerTestUser();
  const own = await seedTestNotification(a.session.user.id);
  await seedTestNotification(b.session.user.id);
  const res = await get(a.session.accessToken);
  assert.equal(res.status, 200, res.text);
  assert.equal(res.body.success, true);
  assert.deepEqual(res.body.data.notifications.map((n: {id: string}) => n.id), [own.id]);
});
test("counts only unread notifications for the current user", async () => {
  const a = await registerTestUser(), b = await registerTestUser();
  await seedTestNotification(a.session.user.id);
  const read = await seedTestNotification(a.session.user.id);
  await prisma.notification.update({where: {id: read.id}, data: {readAt: new Date()}});
  await seedTestNotification(b.session.user.id);
  const res = await get(a.session.accessToken, "/unread-count");
  assert.equal(res.status, 200, res.text);
  assert.equal(res.body.data.unreadCount, 1);
});
test("filters unread notifications", async () => {
  const {session} = await registerTestUser();
  const unread = await seedTestNotification(session.user.id);
  const read = await seedTestNotification(session.user.id);
  await prisma.notification.update({where: {id: read.id}, data: {readAt: new Date()}});
  const res = await get(session.accessToken).query({filter: "unread"});
  assert.equal(res.status, 200, res.text);
  assert.deepEqual(res.body.data.notifications.map((n: {id: string}) => n.id), [unread.id]);
});
test("marks a notification read idempotently", async () => {
  const {session} = await registerTestUser();
  const n = await seedTestNotification(session.user.id);
  const first = await patch(session.accessToken, `/${n.id}/read`);
  assert.equal(first.status, 200, first.text);
  const stored = await prisma.notification.findUniqueOrThrow({where: {id: n.id}});
  assert.ok(stored.readAt);
  const second = await patch(session.accessToken, `/${n.id}/read`);
  assert.equal(second.status, 200, second.text);
  const after = await prisma.notification.findUniqueOrThrow({where: {id: n.id}});
  assert.equal(after.readAt?.getTime(), stored.readAt.getTime());
});
test("cannot mark another user's notification as read", async () => {
  const a = await registerTestUser(), b = await registerTestUser();
  const n = await seedTestNotification(b.session.user.id);
  const res = await patch(a.session.accessToken, `/${n.id}/read`);
  assert.equal(res.status, 404, res.text);
  assert.equal((await prisma.notification.findUniqueOrThrow({where:{id:n.id}})).readAt, null);
});
test("mark-all preserves another user's unread notifications", async () => {
  const a = await registerTestUser(), b = await registerTestUser();
  await seedTestNotification(a.session.user.id);
  await seedTestNotification(a.session.user.id);
  await seedTestNotification(b.session.user.id);
  const res = await patch(a.session.accessToken, "/read-all");
  assert.equal(res.status, 200, res.text);
  assert.equal(await prisma.notification.count({where:{userId:a.session.user.id,readAt:null}}),0);
  assert.equal(await prisma.notification.count({where:{userId:b.session.user.id,readAt:null}}),1);
});
test("rejects invalid notification queries and unauthenticated access", async () => {
  const {session} = await registerTestUser();
  assert.equal((await request(app).get(path)).status,401);
  for (const query of [{limit:0},{limit:51},{filter:"invalid"},{cursor:"invalid-cursor"}]) {
    const res = await get(session.accessToken).query(query);
    assert.equal(res.status,400,res.text);
  }
});
test("donor preferences persist and default to disabled", async () => {
  const {session} = await registerTestDonor();
  const initial = await get(session.accessToken,"/preferences");
  assert.equal(initial.status,200,initial.text);
  assert.equal(initial.body.data.nearbyAlertsEnabled,false);
  await setTestNearbyAlerts(session.accessToken);
  assert.equal((await prisma.donorProfile.findUniqueOrThrow({where:{userId:session.user.id}})).nearbyAlertsEnabled,true);
  await setTestNearbyAlerts(session.accessToken,false);
  assert.equal((await prisma.donorProfile.findUniqueOrThrow({where:{userId:session.user.id}})).nearbyAlertsEnabled,false);
});
