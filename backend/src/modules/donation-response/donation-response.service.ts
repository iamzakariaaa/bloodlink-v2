import { prisma } from "../../config/database.js";
import { Prisma } from "../../generated/prisma/client.js";
import { AppError } from "../../utils/AppError.js";

import {isBloodCompatible} from "../../utils/blood-compatibility.js";

import type {CreateResponseInput,UpdateResponseStatusInput,ResponseQuery} from "./donation-response.schema.js";
import { domainEvents } from "../../events/domain-events.js";

const responseSelect = {
  id: true,
  requestId: true,
  donorId: true,
  status: true,
  message: true,
  createdAt: true,
  updatedAt: true,

  donor: {
    select: {
      id: true,
      fullName: true,

      profile: {
        select: {
          city: true,
        },
      },

      donorProfile: {
        select: {
          bloodGroup: true,
          isAvailable: true,
        },
      },
    },
  },

  request: {
    select: {
      id: true,
      userId: true,
      bloodGroup: true,
      hospital: true,
      city: true,
      urgency: true,
      status: true,
      neededBy: true,
    },
  },
} as const;

// Retry serialization conflicts.
async function runTransaction<T>(
  operation: (
    tx: Prisma.TransactionClient
  ) => Promise<T>
): Promise<T> {
  const maxAttempts = 3;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await prisma.$transaction(
        operation,
        {
          isolationLevel:
            Prisma.TransactionIsolationLevel.Serializable,
        }
      );
    } catch (error) {
      if (
        error instanceof
          Prisma.PrismaClientKnownRequestError &&
        error.code === "P2034"
      ) {
        if (attempt < maxAttempts) {
          continue;
        }

        throw new AppError(
          409,
          "Concurrent update detected. Please try again."
        );
      }

      throw error;
    }
  }

  throw new AppError(
    409,
    "Unable to complete operation"
  );
}

async function expireRequests() {
  await prisma.bloodRequest.updateMany({
    where: {
      status: "OPEN",
      neededBy: {
        lte: new Date(),
      },
    },
    data: {
      status: "EXPIRED",
    },
  });
}

export const donationResponseService = {
  // DONOR RESPONDS TO A BLOOD REQUEST
  async create(
    donorId: string,
    input: CreateResponseInput
  ) {
    try {
      const response = await runTransaction(async (tx) => {
        const request =
          await tx.bloodRequest.findUnique({
            where: {
              id: input.requestId,
            },
          });

        if (!request) {
          throw new AppError(
            404,
            "Blood request not found"
          );
        }

        if (request.userId === donorId) {
          throw new AppError(
            400,
            "You cannot respond to your own request"
          );
        }

        if (
          request.status !== "OPEN" ||
          request.neededBy <= new Date()
        ) {
          throw new AppError(
            409,
            "This blood request is no longer open"
          );
        }

        const donor =
          await tx.donorProfile.findUnique({
            where: {
              userId: donorId,
            },
          });

        if (!donor) {
          throw new AppError(
            403,
            "You must register as a donor first"
          );
        }

        if (!donor.isAvailable) {
          throw new AppError(
            409,
            "Enable donor availability before responding"
          );
        }

        if (
          !isBloodCompatible(
            donor.bloodGroup,
            request.bloodGroup
          )
        ) {
          throw new AppError(
            400,
            "Your registered blood group does not match this request"
          );
        }

        const existing =
          await tx.donationResponse.findUnique({
            where: {
              requestId_donorId: {
                requestId: request.id,
                donorId,
              },
            },
          });

        if (existing) {
          throw new AppError(
            409,
            "You have already responded to this request"
          );
        }

        return tx.donationResponse.create({
          data: {
            requestId: request.id,
            donorId,
            message: input.message || null,
            status: "PENDING",
          },
          select: responseSelect,
        });
      });

      // NEW — PUBLISH AFTER TRANSACTION COMMITS
      domainEvents.publish(
        "donation.response.created",
        {
          requestId: response.requestId,

          responseId: response.id,

          requesterId: response.request.userId,

          donorId: response.donorId,
        }
      );

      return response;

    } catch (error) {
      // Database-level duplicate protection.
      if (
        error instanceof
          Prisma.PrismaClientKnownRequestError &&
        error.code === "P2002"
      ) {
        throw new AppError(
          409,
          "You have already responded to this request"
        );
      }

      throw error;
    }
  },

  // DONOR VIEWS THEIR OWN RESPONSES
  async listMine(
    donorId: string,
    query: ResponseQuery
  ) {
    await expireRequests();

    const where = {
      donorId,
    };

    const [responses, total] =
      await prisma.$transaction([
        prisma.donationResponse.findMany({
          where,
          select: responseSelect,
          skip: (query.page - 1) * query.limit,
          take: query.limit,
          orderBy: [
            { createdAt: "desc" },
            { id: "desc" },
          ],
        }),

        prisma.donationResponse.count({
          where,
        }),
      ]);

    return {
      responses,
      pagination: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.ceil(
          total / query.limit
        ),
      },
    };
  },

  // REQUEST OWNER VIEWS INCOMING RESPONSES
  async listByRequest(
    requestId: string,
    userId: string,
    query: ResponseQuery
  ) {
    await expireRequests();

    const request =
      await prisma.bloodRequest.findUnique({
        where: {
          id: requestId,
        },
        select: {
          userId: true,
        },
      });

    if (!request) {
      throw new AppError(
        404,
        "Blood request not found"
      );
    }

    if (request.userId !== userId) {
      throw new AppError(
        403,
        "You cannot view responses to this request"
      );
    }

    const where = {
      requestId,
    };

    const [responses, total] =
      await prisma.$transaction([
        prisma.donationResponse.findMany({
          where,
          select: responseSelect,
          skip: (query.page - 1) * query.limit,
          take: query.limit,
          orderBy: [
            { createdAt: "desc" },
            { id: "desc" },
          ],
        }),

        prisma.donationResponse.count({
          where,
        }),
      ]);

    return {
      responses,
      pagination: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.ceil(
          total / query.limit
        ),
      },
    };
  },

  // GET CURRENT DONOR'S RESPONSE TO A REQUEST
  async getMyResponse(
    requestId: string,
    donorId: string
  ) {
    await expireRequests();

    return prisma.donationResponse.findUnique({
      where: {
        requestId_donorId: {
          requestId,
          donorId,
        },
      },
      select: responseSelect,
    });
  },

  // ACCEPT, DECLINE OR WITHDRAW A RESPONSE
  async updateStatus(
    responseId: string,
    userId: string,
    input: UpdateResponseStatusInput
  ) {
    const updatedResponse = await runTransaction(
      async (tx) => {
        const response =
          await tx.donationResponse.findUnique({
            where: {
              id: responseId,
            },

            include: {
              request: true,
            },
          });

        if (!response) {
          throw new AppError(
            404,
            "Donation response not found"
          );
        }

        const isDonor =
          response.donorId === userId;

        const isOwner =
          response.request.userId === userId;

        if (!isDonor && !isOwner) {
          throw new AppError(
            403,
            "You cannot modify this response"
          );
        }

        if (
          response.request.status !== "OPEN" ||
          response.request.neededBy <= new Date()
        ) {
          throw new AppError(
            409,
            "This blood request is no longer open"
          );
        }

        if (input.status === "WITHDRAWN") {
          if (!isDonor) {
            throw new AppError(
              403,
              "Only the donor can withdraw a response"
            );
          }

          if (
            response.status !== "PENDING" &&
            response.status !== "ACCEPTED"
          ) {
            throw new AppError(
              409,
              "This response cannot be withdrawn"
            );
          }

        } else {
          if (!isOwner) {
            throw new AppError(
              403,
              "Only the request owner can accept or decline responses"
            );
          }

          if (response.status !== "PENDING") {
            throw new AppError(
              409,
              "Only pending responses can be reviewed"
            );
          }
        }

        // Recheck donor details before acceptance.
        if (input.status === "ACCEPTED") {
          const donor =
            await tx.donorProfile.findUnique({
              where: {
                userId: response.donorId,
              },
            });

          if (
            !donor ||
            !donor.isAvailable ||
            !isBloodCompatible(
              donor.bloodGroup,
              response.request.bloodGroup
            )
          ) {
            throw new AppError(
              409,
              "The donor is no longer available or compatible"
            );
          }
        }

        const result =
          await tx.donationResponse.updateMany({
            where: {
              id: response.id,
              status: response.status,
            },

            data: {
              status: input.status,
            },
          });

        if (result.count !== 1) {
          throw new AppError(
            409,
            "The response has already changed"
          );
        }

        // CREATE CONVERSATION AFTER ACCEPTANCE
        if (input.status === "ACCEPTED") {
          await tx.conversation.upsert({
            where: {
              donationResponseId: response.id,
            },

            create: {
              donationResponseId: response.id,
            },

            update: {},
          });
        }

        return tx.donationResponse.findUniqueOrThrow({
          where: {
            id: response.id,
          },

          select: responseSelect,
        });
      }
    );

    // NEW — PREPARE DOMAIN EVENT PAYLOAD
    const eventPayload = {
      requestId: updatedResponse.requestId,

      responseId: updatedResponse.id,

      requesterId: updatedResponse.request.userId,

      donorId: updatedResponse.donorId,
    };

    // NEW — PUBLISH AFTER SUCCESSFUL COMMIT
    switch (updatedResponse.status) {
      case "ACCEPTED":
        domainEvents.publish(
          "donation.response.accepted",
          eventPayload
        );
        break;

      case "DECLINED":
        domainEvents.publish(
          "donation.response.declined",
          eventPayload
        );
        break;

      case "WITHDRAWN":
        domainEvents.publish(
          "donation.response.withdrawn",
          eventPayload
        );
        break;
    }

    return updatedResponse;
  },
};
