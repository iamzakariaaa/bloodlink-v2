import { prisma } from "../../config/database.js";
import { Prisma } from "../../generated/prisma/client.js";
import { AppError } from "../../utils/AppError.js";
import { domainEvents } from "../../events/domain-events.js";

import type {
  CreateRequestInput,
  UpdateRequestInput,
  RequestQuery,
  RequestStatusInput,
} from "./blood-request.schema.js";

const requestSelect = {
  id: true,
  userId: true,
  patientName: true,
  bloodGroup: true,
  unitsNeeded: true,
  hospital: true,
  city: true,

  // GEOGRAPHIC COORDINATES
  latitude: true,
  longitude: true,

  description: true,
  urgency: true,
  status: true,
  neededBy: true,
  createdAt: true,
  updatedAt: true,

  user: {
    select: {
      id: true,
      fullName: true,
    },
  },
} as const;

// MARK OVERDUE REQUESTS AS EXPIRED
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

export const bloodRequestService = {
  // ==========================================
  // 1. CREATE BLOOD REQUEST
  // ==========================================
  async create(
    userId: string,
    input: CreateRequestInput
  ) {
    const profile =
      await prisma.profile.findUnique({
        where: {
          userId,
        },

        select: {
          id: true,
        },
      });

    if (!profile) {
      throw new AppError(
        400,
        "Complete your personal profile first"
      );
    }

    const request =
      await prisma.bloodRequest.create({
        data: {
          userId,

          patientName: input.patientName,

          bloodGroup: input.bloodGroup,

          unitsNeeded: input.unitsNeeded,

          hospital: input.hospital,

          city: input.city,

          // HOSPITAL LOCATION
          latitude: input.latitude ?? null,

          longitude: input.longitude ?? null,

          description: input.description,

          urgency: input.urgency,

          neededBy: new Date(input.neededBy),
        },

        select: requestSelect,
      });

    // PUBLISH GEOGRAPHIC EVENT AFTER PERSISTENCE
    if (
      request.latitude !== null &&
      request.longitude !== null
    ) {
      domainEvents.publish(
        "blood.request.created",
        {
          requestId: request.id,
        }
      );
    }

    return request;
  },

  // ==========================================
  // 2. LIST OPEN BLOOD REQUESTS
  // ==========================================
  async list(query: RequestQuery) {
    await expireRequests();

    const where: Prisma.BloodRequestWhereInput = {
      status: "OPEN",

      neededBy: {
        gt: new Date(),
      },

      ...(query.bloodGroup && {
        bloodGroup: query.bloodGroup,
      }),

      ...(query.urgency && {
        urgency: query.urgency,
      }),

      ...(query.city && {
        city: {
          equals: query.city,
          mode: "insensitive",
        },
      }),
    };

    const skip =
      (query.page - 1) * query.limit;

    const [requests, total] =
      await prisma.$transaction([
        prisma.bloodRequest.findMany({
          where,

          select: requestSelect,

          skip,

          take: query.limit,

          orderBy: [
            {
              urgency: "desc",
            },

            {
              createdAt: "desc",
            },

            {
              id: "desc",
            },
          ],
        }),

        prisma.bloodRequest.count({
          where,
        }),
      ]);

    return {
      requests,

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

  // ==========================================
  // 3. LIST MY BLOOD REQUESTS
  // ==========================================
  async listMine(
    userId: string,
    query: RequestQuery
  ) {
    await expireRequests();

    const where: Prisma.BloodRequestWhereInput = {
      userId,

      ...(query.bloodGroup && {
        bloodGroup: query.bloodGroup,
      }),

      ...(query.urgency && {
        urgency: query.urgency,
      }),

      ...(query.city && {
        city: {
          equals: query.city,
          mode: "insensitive",
        },
      }),
    };

    const [requests, total] =
      await prisma.$transaction([
        prisma.bloodRequest.findMany({
          where,

          select: requestSelect,

          skip:
            (query.page - 1) * query.limit,

          take: query.limit,

          orderBy: [
            {
              createdAt: "desc",
            },

            {
              id: "desc",
            },
          ],
        }),

        prisma.bloodRequest.count({
          where,
        }),
      ]);

    return {
      requests,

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

  // ==========================================
  // 4. GET BLOOD REQUEST DETAILS
  // ==========================================
  async getById(
    requestId: string,
    userId: string
  ) {
    await expireRequests();

    const request =
      await prisma.bloodRequest.findFirst({
        where: {
          id: requestId,

          OR: [
            {
              userId,
            },

            {
              status: "OPEN",

              neededBy: {
                gt: new Date(),
              },
            },
          ],
        },

        select: requestSelect,
      });

    if (!request) {
      throw new AppError(
        404,
        "Blood request not found"
      );
    }

    return request;
  },

  // ==========================================
  // 5. UPDATE BLOOD REQUEST
  // ==========================================
  async update(
    requestId: string,
    userId: string,
    input: UpdateRequestInput
  ) {
    await expireRequests();

    try {
      return await prisma.$transaction(
        async (tx: Prisma.TransactionClient) => {
          const request =
            await tx.bloodRequest.findUnique({
              where: {
                id: requestId,
              },
            });

          // VERIFY REQUEST EXISTS
          if (!request) {
            throw new AppError(
              404,
              "Blood request not found"
            );
          }

          // VERIFY OWNERSHIP
          if (request.userId !== userId) {
            throw new AppError(
              403,
              "You cannot modify this blood request"
            );
          }

          // VERIFY REQUEST IS STILL OPEN
          if (
            request.status !== "OPEN" ||
            request.neededBy <= new Date()
          ) {
            throw new AppError(
              409,
              "This blood request is no longer open"
            );
          }

          // =====================================
          // PROTECT GEOLOCATED REQUEST INFORMATION
          // =====================================
          if (
            request.latitude !== null &&
            request.longitude !== null
          ) {
            const hospitalChanged =
              input.hospital !== undefined &&
              input.hospital !== request.hospital;

            const cityChanged =
              input.city !== undefined &&
              input.city !== request.city;

            const bloodGroupChanged =
              input.bloodGroup !== undefined &&
              input.bloodGroup !== request.bloodGroup;

            // PROTECT HOSPITAL LOCATION
            if (
              hospitalChanged ||
              cityChanged
            ) {
              throw new AppError(
                409,
                "Hospital and city cannot be changed after publishing a geolocated request"
              );
            }

            // PROTECT GEOGRAPHIC DONOR MATCHING
            if (bloodGroupChanged) {
              throw new AppError(
                409,
                "Blood group cannot be changed after publishing a geolocated request"
              );
            }
          }

          // =====================================
          // PROTECT BLOOD GROUP AFTER RESPONSES
          // =====================================
          if (
            input.bloodGroup &&
            input.bloodGroup !== request.bloodGroup
          ) {
            const responseCount =
              await tx.donationResponse.count({
                where: {
                  requestId,
                },
              });

            if (responseCount > 0) {
              throw new AppError(
                409,
                "Blood group cannot be changed after donors have responded"
              );
            }
          }

          // PREPARE UPDATE FIELDS
          const {
            neededBy,
            ...fields
          } = input;

          // UPDATE ONLY IF REQUEST REMAINS OPEN
          const result =
            await tx.bloodRequest.updateMany({
              where: {
                id: requestId,

                userId,

                status: "OPEN",

                neededBy: {
                  gt: new Date(),
                },
              },

              data: {
                ...fields,

                ...(neededBy && {
                  neededBy: new Date(neededBy),
                }),
              },
            });

          if (result.count !== 1) {
            throw new AppError(
              409,
              "This blood request is no longer open"
            );
          }

          // RETURN UPDATED REQUEST
          return tx.bloodRequest.findUniqueOrThrow({
            where: {
              id: requestId,
            },

            select: requestSelect,
          });
        },

        {
          isolationLevel:
            Prisma.TransactionIsolationLevel.Serializable,
        }
      );

    } catch (error) {
      // HANDLE SERIALIZATION CONFLICTS
      if (
        error instanceof
          Prisma.PrismaClientKnownRequestError &&
        error.code === "P2034"
      ) {
        throw new AppError(
          409,
          "The request has changed. Please try again."
        );
      }

      throw error;
    }
  },

  // ==========================================
  // 6. FULFILL OR CANCEL BLOOD REQUEST
  // ==========================================
  async updateStatus(
    requestId: string,
    userId: string,
    input: RequestStatusInput
  ) {
    await expireRequests();

    try {
      const result = await prisma.$transaction(
        async (tx: Prisma.TransactionClient) => {
          const request =
            await tx.bloodRequest.findUnique({
              where: {
                id: requestId,
              },
            });

          // VERIFY REQUEST EXISTS
          if (!request) {
            throw new AppError(
              404,
              "Blood request not found"
            );
          }

          // VERIFY OWNERSHIP
          if (request.userId !== userId) {
            throw new AppError(
              403,
              "You cannot modify this blood request"
            );
          }

          // VERIFY REQUEST IS STILL OPEN
          if (
            request.status !== "OPEN" ||
            request.neededBy <= new Date()
          ) {
            throw new AppError(
              409,
              "This blood request is no longer open"
            );
          }

          // COLLECT PARTICIPATING DONORS
          const responses =
            await tx.donationResponse.findMany({
              where: {
                requestId,

                status: {
                  in: [
                    "PENDING",
                    "ACCEPTED",
                  ],
                },
              },

              select: {
                donorId: true,
              },
            });

          // UPDATE REQUEST STATUS
          const updated =
            await tx.bloodRequest.updateMany({
              where: {
                id: requestId,

                userId,

                status: "OPEN",

                neededBy: {
                  gt: new Date(),
                },
              },

              data: {
                status: input.status,
              },
            });

          if (updated.count !== 1) {
            throw new AppError(
              409,
              "This blood request is no longer open"
            );
          }

          // RETRIEVE UPDATED REQUEST
          const updatedRequest =
            await tx.bloodRequest.findUniqueOrThrow({
              where: {
                id: requestId,
              },

              select: requestSelect,
            });

          // RETURN BUSINESS RESULT AND EVENT DATA
          return {
            request: updatedRequest,

            donorIds: responses.map(
              (response) => response.donorId
            ),
          };
        },

        {
          isolationLevel:
            Prisma.TransactionIsolationLevel.Serializable,
        }
      );

      // =====================================
      // PUBLISH EVENTS AFTER TRANSACTION COMMIT
      // =====================================

      const eventPayload = {
        requestId: result.request.id,

        requesterId: result.request.userId,

        donorIds: result.donorIds,
      };

      switch (result.request.status) {
        case "FULFILLED":
          domainEvents.publish(
            "blood.request.fulfilled",
            eventPayload
          );
          break;

        case "CANCELLED":
          domainEvents.publish(
            "blood.request.cancelled",
            eventPayload
          );
          break;
      }

      return result.request;

    } catch (error) {
      // HANDLE SERIALIZATION CONFLICTS
      if (
        error instanceof
          Prisma.PrismaClientKnownRequestError &&
        error.code === "P2034"
      ) {
        throw new AppError(
          409,
          "The request has changed. Please try again."
        );
      }

      throw error;
    }
  },
};