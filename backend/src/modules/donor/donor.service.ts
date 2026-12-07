import { prisma } from "../../config/database.js";

import type {
  Prisma,
} from "../../generated/prisma/client.js";

import { TopK } from "../../algorithms/top-k.js";

import {
  getCompatibleDonorGroups,
} from "../../utils/blood-compatibility.js";

import {
  rankDonor,
  compareDonors,
  type RankedDonor,
} from "./donor.ranking.js";

import type {
  DonorSearchInput,
} from "./donor.schema.js";

const BATCH_SIZE = 200;

export const donorService = {
  async search(
    userId: string,
    input: DonorSearchInput
  ) {
    const compatibleGroups =
      getCompatibleDonorGroups(
        input.bloodGroup
      );

    const where: Prisma.DonorProfileWhereInput = {
      userId: {
        not: userId,
      },

      isAvailable: true,

      bloodGroup: {
        in: compatibleGroups,
      },

      user: {
        profile: {
          is: input.city
            ? {
                city: {
                  equals: input.city,
                  mode: "insensitive",
                },
              }
            : {},
        },
      },
    };

    const topDonors = new TopK<RankedDonor>(
      input.limit,
      compareDonors
    );

    let cursorId: string | undefined;

    let totalMatched = 0;

    while (true) {
      const batch =
        await prisma.donorProfile.findMany({
          where: {
            ...where,

            ...(cursorId && {
              id: {
                gt: cursorId,
              },
            }),
          },

          take: BATCH_SIZE,

          orderBy: {
            id: "asc",
          },

          select: {
            id: true,
            bloodGroup: true,

            user: {
              select: {
                profile: {
                  select: {
                    city: true,
                  },
                },
              },
            },
          },
        });

      if (batch.length === 0) {
        break;
      }

      for (const donor of batch) {
        const city = donor.user.profile?.city;

        if (!city) {
          continue;
        }

        totalMatched += 1;

        const candidate = rankDonor(
          {
            id: donor.id,
            bloodGroup: donor.bloodGroup,
            city,
          },
          input.bloodGroup
        );

        topDonors.add(candidate);
      }

      cursorId = batch[batch.length - 1].id;

      if (batch.length < BATCH_SIZE) {
        break;
      }
    }

    const donors = topDonors.results();

    return {
      donors,

      metadata: {
        requestedBloodGroup:
          input.bloodGroup,

        compatibleBloodGroups:
          compatibleGroups,

        city: input.city ?? null,

        totalMatched,

        returned: donors.length,

        limit: input.limit,
      },
    };
  },
};
