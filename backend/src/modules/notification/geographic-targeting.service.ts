import { prisma } from "../../config/database.js";

import {
  BloodGroup,
} from "../../generated/prisma/enums.js";

import {
  isBloodCompatible,
} from "../../utils/blood-compatibility.js";

import type { Prisma } from "../../generated/prisma/client.js";

// GEOGRAPHIC TARGETING CONFIGURATION
const SEARCH_RADIUS_METERS = 10_000;

const MAX_RECIPIENTS = 100;

const MAX_LOCATION_AGE_MS =
  7 * 24 * 60 * 60 * 1000;

interface GeographicRecipient {
  userId: string;
  distanceMeters: number;
}

export const geographicTargetingService = {

    async findEligibleDonors(
        requestId: string,
        db: Prisma.TransactionClient = prisma
    ): Promise<GeographicRecipient[]> {

    // 1. RETRIEVE CURRENT BLOOD REQUEST
    const request =
      await db.bloodRequest.findUnique({
        where: {
          id: requestId,
        },

        select: {
          id: true,
          userId: true,
          bloodGroup: true,
          latitude: true,
          longitude: true,
          status: true,
          neededBy: true,
        },
      });

    // 2. VERIFY REQUEST IS STILL ELIGIBLE
    if (
      !request ||
      request.status !== "OPEN" ||
      request.neededBy.getTime() <= Date.now() ||
      request.latitude === null ||
      request.longitude === null
    ) {
      return [];
    }

    // 3. DETERMINE COMPATIBLE BLOOD GROUPS
    const compatibleGroups =
      Object.values(BloodGroup).filter(
        (donorBloodGroup) =>
          isBloodCompatible(
            donorBloodGroup,
            request.bloodGroup
          )
      );

    // 4. CALCULATE LOCATION FRESHNESS
    const minimumLocationDate = new Date(
      Date.now() - MAX_LOCATION_AGE_MS
    );

    // 5. FIND CLOSEST ELIGIBLE DONORS
    const recipients =
      await db.$queryRaw<GeographicRecipient[]>`
        WITH search_origin AS (
          SELECT ST_SetSRID(
            ST_MakePoint(
              ${request.longitude}::double precision,
              ${request.latitude}::double precision
            ),
            4326
          )::geography AS point
        )

        SELECT
          dp."userId" AS "userId",

          ST_Distance(
            dl.location,
            origin.point
          ) AS "distanceMeters"

        FROM donor_profiles dp

        INNER JOIN donor_locations dl
          ON dl."donorProfileId" = dp.id

        CROSS JOIN search_origin origin

        WHERE
          dp."isAvailable" = TRUE

          AND dp."nearbyAlertsEnabled" = TRUE

          AND dp."userId" <> ${request.userId}::uuid

          AND dp."bloodGroup"::text =
            ANY(${compatibleGroups}::text[])

          AND dl."updatedAt" >= ${minimumLocationDate}

          AND ST_DWithin(
            dl.location,
            origin.point,
            ${SEARCH_RADIUS_METERS}::double precision
          )

          AND NOT EXISTS (
            SELECT 1
            FROM donation_responses dr

            WHERE
              dr."requestId" = ${request.id}::uuid

              AND dr."donorId" = dp."userId"
          )

        ORDER BY
          "distanceMeters" ASC,
          dp."userId" ASC

        LIMIT ${MAX_RECIPIENTS}
      `;

    return recipients;
  },
};