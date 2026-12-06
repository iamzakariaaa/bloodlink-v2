import { randomBytes } from "node:crypto";

import { prisma } from "../../config/database.js";
import { Prisma } from "../../generated/prisma/client.js";
import { AppError } from "../../utils/AppError.js";

import {
  hashPassword,
  verifyPassword,
} from "../../utils/password.js";

import {
  generateAccessToken,
  generateRefreshToken,
  hashToken,
  getRefreshTokenExpiry,
} from "../../utils/token.js";

import type {
  RegisterInput,
  LoginInput,
  RefreshInput,
} from "./auth.schema.js";

const publicUserSelect = {
  id: true,
  fullName: true,
  email: true,
  createdAt: true,
} as const;

const dummyPasswordHash =
  `${randomBytes(16).toString("hex")}:${randomBytes(64).toString("hex")}`;

async function createSession(userId: string) {
  const refreshToken = generateRefreshToken();

  const session = await prisma.session.create({
    data: {
      userId,
      tokenHash: hashToken(refreshToken),
      expiresAt: getRefreshTokenExpiry(),
    },
  });

  return {
    accessToken: generateAccessToken(
      userId,
      session.id
    ),
    refreshToken,
  };
}

export const authService = {
  // REGISTER
  async register(input: RegisterInput) {
    const existingUser = await prisma.user.findUnique({
      where: {
        email: input.email,
      },
      select: {
        id: true,
      },
    });

    if (existingUser) {
      throw new AppError(
        409,
        "An account with this email already exists"
      );
    }

    const passwordHash = await hashPassword(
      input.password
    );

    const refreshToken = generateRefreshToken();

    try {
      return await prisma.$transaction(
        async (tx: Prisma.TransactionClient) => {
          const user = await tx.user.create({
            data: {
              fullName: input.fullName,
              email: input.email,
              passwordHash,
            },
            select: publicUserSelect,
          });

          const session = await tx.session.create({
            data: {
              userId: user.id,
              tokenHash: hashToken(refreshToken),
              expiresAt: getRefreshTokenExpiry(),
            },
          });

          return {
            user,
            accessToken: generateAccessToken(
              user.id,
              session.id
            ),
            refreshToken,
          };
        }
      );
    } catch (error) {
      if (
        error instanceof
          Prisma.PrismaClientKnownRequestError &&
        error.code === "P2002"
      ) {
        throw new AppError(
          409,
          "An account with this email already exists"
        );
      }

      throw error;
    }
  },

  // LOGIN
  async login(input: LoginInput) {
    const user = await prisma.user.findUnique({
      where: {
        email: input.email,
      },
      select: {
        ...publicUserSelect,
        passwordHash: true,
      },
    });

    const passwordMatches = await verifyPassword(
      input.password,
      user?.passwordHash ?? dummyPasswordHash
    );

    if (!user || !passwordMatches) {
      throw new AppError(
        401,
        "Invalid email or password"
      );
    }

    const tokens = await createSession(user.id);

    const { passwordHash, ...publicUser } = user;

    return {
      user: publicUser,
      ...tokens,
    };
  },

  // REFRESH TOKEN
  async refresh(input: RefreshInput) {
    const currentHash = hashToken(
      input.refreshToken
    );

    const session = await prisma.session.findUnique({
      where: {
        tokenHash: currentHash,
      },
      select: {
        id: true,
        userId: true,
        expiresAt: true,
        revokedAt: true,
        user: {
          select: publicUserSelect,
        },
      },
    });

    if (
      !session ||
      session.revokedAt ||
      session.expiresAt <= new Date()
    ) {
      throw new AppError(
        401,
        "Invalid or expired refresh token"
      );
    }

    const newRefreshToken = generateRefreshToken();

    const accessToken = generateAccessToken(
      session.userId,
      session.id
    );

    const result = await prisma.session.updateMany({
      where: {
        id: session.id,
        tokenHash: currentHash,
        revokedAt: null,
        expiresAt: {
          gt: new Date(),
        },
      },
      data: {
        tokenHash: hashToken(newRefreshToken),
      },
    });

    if (result.count !== 1) {
      throw new AppError(
        401,
        "Refresh token is no longer valid"
      );
    }

    return {
      user: session.user,
      accessToken,
      refreshToken: newRefreshToken,
    };
  },

  // LOGOUT
  async logout(
    userId: string,
    sessionId: string
  ): Promise<void> {
    await prisma.session.updateMany({
      where: {
        id: sessionId,
        userId,
        revokedAt: null,
      },
      data: {
        revokedAt: new Date(),
      },
    });
  },

  // CURRENT USER
  async me(userId: string) {
    const user = await prisma.user.findUnique({
      where: {
        id: userId,
      },
      select: publicUserSelect,
    });

    if (!user) {
      throw new AppError(404, "User not found");
    }

    return user;
  },
};
