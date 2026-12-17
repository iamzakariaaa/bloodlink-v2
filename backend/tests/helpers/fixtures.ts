import "./test-env.js";

import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import request from "supertest";
import type {
  CreateRequestInput,
} from "../../src/modules/blood-request/blood-request.schema.js";
import { prisma } from "../../src/config/database.js";

import {
  conversationService,
} from "../../src/modules/conversation/conversation.service.js";

import {
  sendMessageSchema,
} from "../../src/modules/conversation/conversation.schema.js";
import app from "../../src/app.js";

export interface TestUser {
  id: string;
  fullName: string;
  email: string;
  createdAt: string;
}

export interface TestAuthSession {
  user: TestUser;
  accessToken: string;
  refreshToken: string;
}

export interface RegisterInput {
  fullName: string;
  email: string;
  password: string;
}

export function createRegisterInput(
  overrides: Partial<RegisterInput> = {}
): RegisterInput {
  return {
    fullName: "BloodLink Test User",
    email: `${randomUUID()}@example.com`,
    password: "BloodLinkTestPassword123!",
    ...overrides,
  };
}

export async function registerTestUser(
  overrides: Partial<RegisterInput> = {}
) {
  const input = createRegisterInput(overrides);

  const response = await request(app)
    .post("/api/auth/register")
    .send(input);

  assert.equal(
    response.status,
    201,
    response.text
  );

  assert.equal(response.body.success, true);

  const session =
    response.body.data as TestAuthSession;

  assert.ok(session.user.id);
  assert.ok(session.accessToken);
  assert.ok(session.refreshToken);

  return {
    input,
    session,
  };
}

export function authHeader(
  accessToken: string
): string {
  return `Bearer ${accessToken}`;
}

export interface ProfileInput {
  phone: string;
  city: string;
}

export interface DonorProfileInput {
  bloodGroup:
    | "O_NEGATIVE"
    | "O_POSITIVE"
    | "A_NEGATIVE"
    | "A_POSITIVE"
    | "B_NEGATIVE"
    | "B_POSITIVE"
    | "AB_NEGATIVE"
    | "AB_POSITIVE";

  isAvailable: boolean;
  lastDonationAt?: string | null;
}

export async function createTestProfile(
  accessToken: string,
  overrides: Partial<ProfileInput> = {}
) {
  const input: ProfileInput = {
    phone: "+212600000001",
    city: "Fes",
    ...overrides,
  };

  const response = await request(app)
    .put("/api/profile/me")
    .set(
      "Authorization",
      authHeader(accessToken)
    )
    .send(input);

  assert.equal(
    response.status,
    200,
    response.text
  );

  assert.equal(response.body.success, true);

  return response.body.data;
}

export async function registerUserWithProfile(
  profileOverrides: Partial<ProfileInput> = {}
) {
  const { input, session } =
    await registerTestUser();

  const profile = await createTestProfile(
    session.accessToken,
    profileOverrides
  );

  return {
    input,
    session,
    profile,
  };
}

export async function createTestDonorProfile(
  accessToken: string,
  overrides: Partial<DonorProfileInput> = {}
) {
  const input: DonorProfileInput = {
    bloodGroup: "O_NEGATIVE",
    isAvailable: true,
    ...overrides,
  };

  const response = await request(app)
    .put("/api/profile/donor")
    .set(
      "Authorization",
      authHeader(accessToken)
    )
    .send(input);

  assert.equal(
    response.status,
    200,
    response.text
  );

  assert.equal(response.body.success, true);

  return response.body.data;
}

export async function registerTestDonor(
  donorOverrides: Partial<DonorProfileInput> = {},
  profileOverrides: Partial<ProfileInput> = {}
) {
  const { input, session, profile } =
    await registerUserWithProfile(
      profileOverrides
    );

  const donorProfile =
    await createTestDonorProfile(
      session.accessToken,
      donorOverrides
    );

  return {
    input,
    session,
    profile,
    donorProfile,
  };
}
export function createBloodRequestInput(
  overrides: Partial<CreateRequestInput> = {}
): CreateRequestInput {
  return {
    patientName: "Test Patient",
    bloodGroup: "A_POSITIVE",
    unitsNeeded: 2,
    hospital: "Test Hospital",
    city: "Fes",
    description: "Integration test blood request",
    urgency: "NORMAL",

    neededBy: new Date(
      Date.now() + 24 * 60 * 60 * 1000
    ).toISOString(),

    ...overrides,
  };
}

export async function createTestBloodRequest(
  accessToken: string,
  overrides: Partial<CreateRequestInput> = {}
) {
  const input = createBloodRequestInput(overrides);

  const response = await request(app)
    .post("/api/requests")
    .set(
      "Authorization",
      authHeader(accessToken)
    )
    .send(input);

  assert.equal(
    response.status,
    201,
    response.text
  );

  assert.equal(response.body.success, true);
  assert.ok(response.body.data.id);

  return response.body.data;
}

export async function registerRequester(
  overrides: Partial<CreateRequestInput> = {}
) {
  const { input, session, profile } =
    await registerUserWithProfile();

  const bloodRequest =
    await createTestBloodRequest(
      session.accessToken,
      overrides
    );

  return {
    input,
    session,
    profile,
    bloodRequest,
  };
}

export function sendDonationResponse(
  accessToken: string,
  requestId: string,
  message: string | null = "I am available to donate."
) {
  return request(app)
    .post("/api/responses")
    .set(
      "Authorization",
      authHeader(accessToken)
    )
    .send({
      requestId,
      message,
    });
}

export async function createTestDonationResponse(
  accessToken: string,
  requestId: string,
  message: string | null = "I am available to donate."
) {
  const response = await sendDonationResponse(
    accessToken,
    requestId,
    message
  );

  assert.equal(
    response.status,
    201,
    response.text
  );

  assert.equal(response.body.success, true);
  assert.ok(response.body.data.id);

  return response.body.data;
}

export async function createDonationScenario(
  donorOverrides: Partial<DonorProfileInput> = {}
) {
  const owner = await registerRequester();

  const donor = await registerTestDonor(
    donorOverrides,
    {
      phone: "+212600000002",
    }
  );

  const donationResponse =
    await createTestDonationResponse(
      donor.session.accessToken,
      owner.bloodRequest.id
    );

  return {
    owner,
    donor,
    donationResponse,
  };
}

export function changeDonationResponseStatus(
  accessToken: string,
  responseId: string,
  status: "ACCEPTED" | "DECLINED" | "WITHDRAWN"
) {
  return request(app)
    .patch(`/api/responses/${responseId}/status`)
    .set(
      "Authorization",
      authHeader(accessToken)
    )
    .send({ status });
}

export interface TestCoordinates {
  latitude: number;
  longitude: number;
}

export async function shareTestLocation(
  accessToken: string,
  coordinates: TestCoordinates = {
    latitude: 34.0331,
    longitude: -5.0003,
  }
) {
  const response = await request(app)
    .put("/api/donors/location")
    .set(
      "Authorization",
      authHeader(accessToken)
    )
    .send(coordinates);

  assert.equal(
    response.status,
    200,
    response.text
  );

  assert.equal(response.body.success, true);

  return response.body.data;
}

export async function registerLocatedDonor(
  donorOverrides: Partial<DonorProfileInput> = {},
  coordinates: TestCoordinates = {
    latitude: 34.0331,
    longitude: -5.0003,
  },
  profileOverrides: Partial<ProfileInput> = {}
) {
  const donor = await registerTestDonor(
    donorOverrides,
    profileOverrides
  );

  const location = await shareTestLocation(
    donor.session.accessToken,
    coordinates
  );

  return {
    ...donor,
    location,
  };
}

export async function createConversationScenario() {
  const scenario = await createDonationScenario();
  const response = await changeDonationResponseStatus(
    scenario.owner.session.accessToken,
    scenario.donationResponse.id,
    "ACCEPTED"
  );
  assert.equal(response.status, 200, response.text);
  const conversation = await prisma.conversation.findUniqueOrThrow({
    where: { donationResponseId: scenario.donationResponse.id },
  });
  return { ...scenario, conversation };
}

export async function createTestMessage(
  senderId: string,
  conversationId: string,
  content: string = "Test message",
  clientMessageId: string = randomUUID()
) {
  const input = sendMessageSchema.parse({ conversationId, clientMessageId, content });
  return conversationService.sendMessage(senderId, input);
}

export async function seedTestNotification(userId: string, title = "Test notification") {
  return prisma.notification.create({
    data: { userId, type: "NEARBY_BLOOD_REQUEST", title, body: "Synthetic test notification" },
  });
}

export async function setTestNearbyAlerts(accessToken: string, nearbyAlertsEnabled = true) {
  const res = await request(app).patch("/api/notifications/preferences")
    .set("Authorization", authHeader(accessToken)).send({ nearbyAlertsEnabled });
  assert.equal(res.status, 200, res.text);
  return res.body.data;
}
