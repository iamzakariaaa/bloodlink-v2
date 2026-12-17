import "../helpers/test-env.js";

import {
  test,
  before,
  beforeEach,
  after,
} from "node:test";

import assert from "node:assert/strict";
import request from "supertest";

import app from "../../src/app.js";

import {
  prisma,
  connectTestDatabase,
  resetTestDatabase,
  disconnectTestDatabase,
} from "../helpers/test-database.js";

import {
  createRegisterInput,
  registerTestUser,
  authHeader,
} from "../helpers/fixtures.js";

import {
  verifyPassword,
} from "../../src/utils/password.js";

import {
  hashToken,
} from "../../src/utils/token.js";

// DATABASE LIFECYCLE

before(async () => {
  await connectTestDatabase();
});

beforeEach(async () => {
  await resetTestDatabase();
});

after(async () => {
  try {
    await resetTestDatabase();
  } finally {
    await disconnectTestDatabase();
  }
});

// REGISTRATION

test("registers a user and persists a session", async () => {
  const { input, session } =
    await registerTestUser();

  // Verify the API response.
  assert.equal(session.user.email, input.email);
  assert.equal(
    session.user.fullName,
    input.fullName
  );

  assert.ok(!("passwordHash" in session.user));
  assert.ok(!("password" in session.user));

  // Verify the persisted user.
  const user = await prisma.user.findUnique({
    where: {
      email: input.email,
    },
  });

  assert.ok(user);
  assert.equal(user.id, session.user.id);

  assert.notEqual(
    user.passwordHash,
    input.password
  );

  assert.equal(
    await verifyPassword(
      input.password,
      user.passwordHash
    ),
    true
  );

  // Verify the persisted session.
  const sessions = await prisma.session.findMany({
    where: {
      userId: user.id,
    },
  });

  assert.equal(sessions.length, 1);

  const storedSession = sessions[0]!;

  assert.equal(
    storedSession.tokenHash,
    hashToken(session.refreshToken)
  );

  assert.notEqual(
    storedSession.tokenHash,
    session.refreshToken
  );

  assert.equal(storedSession.revokedAt, null);

  assert.ok(
    storedSession.expiresAt.getTime() > Date.now()
  );
});

test("rejects duplicate registration", async () => {
  const { input } = await registerTestUser();

  const response = await request(app)
    .post("/api/auth/register")
    .send(input);

  assert.equal(response.status, 409);
  assert.equal(response.body.success, false);

  assert.equal(await prisma.user.count(), 1);
  assert.equal(await prisma.session.count(), 1);
});

test("rejects registration with an invalid email", async () => {
  const input = createRegisterInput({
    email: "invalid-email",
  });

  const response = await request(app)
    .post("/api/auth/register")
    .send(input);

  assert.equal(response.status, 400);

  assert.equal(await prisma.user.count(), 0);
  assert.equal(await prisma.session.count(), 0);
});

test("rejects registration with a short password", async () => {
  const input = createRegisterInput({
    password: "short",
  });

  const response = await request(app)
    .post("/api/auth/register")
    .send(input);

  assert.equal(response.status, 400);

  assert.equal(await prisma.user.count(), 0);
  assert.equal(await prisma.session.count(), 0);
});

// LOGIN

test("logs in and creates another session", async () => {
  const { input, session } =
    await registerTestUser();

  const response = await request(app)
    .post("/api/auth/login")
    .send({
      email: input.email,
      password: input.password,
    });

  assert.equal(response.status, 200);
  assert.equal(response.body.success, true);

  assert.equal(
    response.body.data.user.id,
    session.user.id
  );

  assert.ok(response.body.data.accessToken);
  assert.ok(response.body.data.refreshToken);

  assert.notEqual(
    response.body.data.refreshToken,
    session.refreshToken
  );

  assert.ok(
    !("passwordHash" in response.body.data.user)
  );

  assert.equal(
    await prisma.session.count({
      where: {
        userId: session.user.id,
      },
    }),
    2
  );
});

test("rejects login with an incorrect password", async () => {
  const { input } = await registerTestUser();

  const response = await request(app)
    .post("/api/auth/login")
    .send({
      email: input.email,
      password: "IncorrectPassword123!",
    });

  assert.equal(response.status, 401);

  assert.equal(await prisma.session.count(), 1);
});

test("rejects login for an unknown user", async () => {
  const response = await request(app)
    .post("/api/auth/login")
    .send({
      email: "unknown@example.com",
      password: "BloodLinkTestPassword123!",
    });

  assert.equal(response.status, 401);

  assert.equal(await prisma.user.count(), 0);
  assert.equal(await prisma.session.count(), 0);
});

// AUTHENTICATION MIDDLEWARE

test("returns the authenticated user", async () => {
  const { session } = await registerTestUser();

  const response = await request(app)
    .get("/api/auth/me")
    .set(
      "Authorization",
      authHeader(session.accessToken)
    );

  assert.equal(response.status, 200);
  assert.equal(response.body.success, true);

  assert.equal(
    response.body.data.id,
    session.user.id
  );

  assert.equal(
    response.body.data.email,
    session.user.email
  );

  assert.ok(
    !("passwordHash" in response.body.data)
  );
});

test("rejects requests without an access token", async () => {
  const response = await request(app)
    .get("/api/auth/me");

  assert.equal(response.status, 401);
});

test("rejects requests with an invalid access token", async () => {
  const response = await request(app)
    .get("/api/auth/me")
    .set(
      "Authorization",
      authHeader("invalid-token")
    );

  assert.equal(response.status, 401);
});

// REFRESH TOKEN ROTATION

test("rotates the refresh token without creating another session", async () => {
  const { session } = await registerTestUser();

  const oldSession =
    await prisma.session.findUniqueOrThrow({
      where: {
        tokenHash: hashToken(
          session.refreshToken
        ),
      },
    });

  const response = await request(app)
    .post("/api/auth/refresh")
    .send({
      refreshToken: session.refreshToken,
    });

  assert.equal(response.status, 200);
  assert.equal(response.body.success, true);

  const newRefreshToken =
    response.body.data.refreshToken;

  assert.ok(response.body.data.accessToken);

  assert.notEqual(
    newRefreshToken,
    session.refreshToken
  );

  const updatedSession =
    await prisma.session.findUniqueOrThrow({
      where: {
        id: oldSession.id,
      },
    });

  assert.equal(
    updatedSession.tokenHash,
    hashToken(newRefreshToken)
  );

  assert.notEqual(
    updatedSession.tokenHash,
    oldSession.tokenHash
  );

  assert.equal(
    updatedSession.expiresAt.getTime(),
    oldSession.expiresAt.getTime()
  );

  assert.equal(await prisma.session.count(), 1);

  // Verify that the returned access token works.
  const me = await request(app)
    .get("/api/auth/me")
    .set(
      "Authorization",
      authHeader(response.body.data.accessToken)
    );

  assert.equal(me.status, 200);
});

test("rejects reuse of a rotated refresh token", async () => {
  const { session } = await registerTestUser();

  const first = await request(app)
    .post("/api/auth/refresh")
    .send({
      refreshToken: session.refreshToken,
    });

  assert.equal(first.status, 200);

  const second = await request(app)
    .post("/api/auth/refresh")
    .send({
      refreshToken: session.refreshToken,
    });

  assert.equal(second.status, 401);

  assert.equal(await prisma.session.count(), 1);

  const storedSession =
    await prisma.session.findFirstOrThrow();

  assert.equal(
    storedSession.tokenHash,
    hashToken(first.body.data.refreshToken)
  );
});

test("rejects expired refresh tokens", async () => {
  const { session } = await registerTestUser();

  await prisma.session.update({
    where: {
      tokenHash: hashToken(
        session.refreshToken
      ),
    },
    data: {
      expiresAt: new Date(Date.now() - 1000),
    },
  });

  const response = await request(app)
    .post("/api/auth/refresh")
    .send({
      refreshToken: session.refreshToken,
    });

  assert.equal(response.status, 401);
});

test("rejects access tokens belonging to expired sessions", async () => {
  const { session } = await registerTestUser();

  await prisma.session.update({
    where: {
      tokenHash: hashToken(
        session.refreshToken
      ),
    },
    data: {
      expiresAt: new Date(Date.now() - 1000),
    },
  });

  const response = await request(app)
    .get("/api/auth/me")
    .set(
      "Authorization",
      authHeader(session.accessToken)
    );

  assert.equal(response.status, 401);
});

// LOGOUT

test("logout revokes the current session", async () => {
  const { session } = await registerTestUser();

  const response = await request(app)
    .post("/api/auth/logout")
    .set(
      "Authorization",
      authHeader(session.accessToken)
    );

  assert.equal(response.status, 200);
  assert.equal(response.body.success, true);

  const storedSession =
    await prisma.session.findUniqueOrThrow({
      where: {
        tokenHash: hashToken(
          session.refreshToken
        ),
      },
    });

  assert.ok(storedSession.revokedAt);

  // The old access token must no longer work.
  const me = await request(app)
    .get("/api/auth/me")
    .set(
      "Authorization",
      authHeader(session.accessToken)
    );

  assert.equal(me.status, 401);

  // The old refresh token must no longer work.
  const refresh = await request(app)
    .post("/api/auth/refresh")
    .send({
      refreshToken: session.refreshToken,
    });

  assert.equal(refresh.status, 401);
});

test("logout does not revoke another active session", async () => {
  const { input, session } =
    await registerTestUser();

  const login = await request(app)
    .post("/api/auth/login")
    .send({
      email: input.email,
      password: input.password,
    });

  assert.equal(login.status, 200);

  const secondAccessToken =
    login.body.data.accessToken;

  const logout = await request(app)
    .post("/api/auth/logout")
    .set(
      "Authorization",
      authHeader(session.accessToken)
    );

  assert.equal(logout.status, 200);

  const secondSession = await request(app)
    .get("/api/auth/me")
    .set(
      "Authorization",
      authHeader(secondAccessToken)
    );

  assert.equal(secondSession.status, 200);

  const sessions = await prisma.session.findMany({
    where: {
      userId: session.user.id,
    },
  });

  assert.equal(sessions.length, 2);

  assert.equal(
    sessions.filter(
      (item) => item.revokedAt !== null
    ).length,
    1
  );
});