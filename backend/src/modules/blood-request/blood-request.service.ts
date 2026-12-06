import { prisma } from "../../config/database.js";
import { Prisma } from "../../generated/prisma/client.js";
import { AppError } from "../../utils/AppError.js";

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

// Mark overdue requests as expired.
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

async function verifyOwnership(
  requestId: string,
  userId: string
) {
  const request =
    await prisma.bloodRequest.findUnique({
      where: {
        id: requestId,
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
      "You cannot modify this blood request"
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

  return request;
}

export const bloodRequestService = {
  // CREATE REQUEST
  async create(
    userId: string,
    input: CreateRequestInput
  ) {
    const profile = await prisma.profile.findUnique({
      where: { userId },
      select: { id: true },
    });

    if (!profile) {
      throw new AppError(
        400,
        "Complete your personal profile first"
      );
    }

    return prisma.bloodRequest.create({
      data: {
        userId,
        patientName: input.patientName,
        bloodGroup: input.bloodGroup,
        unitsNeeded: input.unitsNeeded,
        hospital: input.hospital,
        city: input.city,
        description: input.description,
        urgency: input.urgency,
        neededBy: new Date(input.neededBy),
      },
      select: requestSelect,
    });
  },

  // LIST OPEN REQUESTS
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

    const skip = (query.page - 1) * query.limit;

    const [requests, total] =
      await prisma.$transaction([
        prisma.bloodRequest.findMany({
          where,
          select: requestSelect,
          skip,
          take: query.limit,
          orderBy: [
            { urgency: "desc" },
            { createdAt: "desc" },
            { id: "desc" },
          ],
        }),

        prisma.bloodRequest.count({ where }),
      ]);

    return {
      requests,
      pagination: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.ceil(total / query.limit),
      },
    };
  },

  // LIST MY REQUESTS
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
          skip: (query.page - 1) * query.limit,
          take: query.limit,
          orderBy: [
            { createdAt: "desc" },
            { id: "desc" },
          ],
        }),

        prisma.bloodRequest.count({ where }),
      ]);

    return {
      requests,
      pagination: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.ceil(total / query.limit),
      },
    };
  },

  // GET REQUEST DETAILS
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
            { userId },
            {
              status: "OPEN",
              neededBy: { gt: new Date() },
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

  // UPDATE REQUEST
  async update(
    requestId: string,
    userId: string,
    input: UpdateRequestInput
  ) {
    await expireRequests();

    await verifyOwnership(requestId, userId);

    const { neededBy, ...fields } = input;

    const result =
      await prisma.bloodRequest.updateMany({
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

    return this.getById(requestId, userId);
  },

  // FULFILL OR CANCEL REQUEST
  async updateStatus(
    requestId: string,
    userId: string,
    input: RequestStatusInput
  ) {
    await expireRequests();

    await verifyOwnership(requestId, userId);

    const result =
      await prisma.bloodRequest.updateMany({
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

    if (result.count !== 1) {
      throw new AppError(
        409,
        "This blood request is no longer open"
      );
    }

    return this.getById(requestId, userId);
  },
};
