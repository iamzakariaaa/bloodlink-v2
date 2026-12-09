import { prisma } from "../../config/database.js";
import { Prisma } from "../../generated/prisma/client.js";

import { getCompatibleDonorGroups } from "../../utils/blood-compatibility.js";

import { TopK } from "../../algorithms/top-k.js";

import {
  rankNearbyDonor,
  compareNearbyDonors,
} from "./donor.ranking.js";

import {
  approximateCoordinates,
  getDistanceBand,
} from "../../utils/location.js";

import type {
  NearbyDonorSearchInput,
} from "./donor.schema.js";

import type {
  NearbyDonorCandidate,
  RankedNearbyDonor,
} from "./donor.ranking.js";

export const donorNearbyService = {
  async searchNearby(
    userId: string,
    input: NearbyDonorSearchInput
  ) {
    const compatibleGroups =
      getCompatibleDonorGroups(input.bloodGroup);

    const radiusMeters = input.radiusKm * 1000;

    const origin = approximateCoordinates(input);

    const candidates =
      await prisma.$queryRaw<NearbyDonorCandidate[]>`

        WITH search_origin AS (
          SELECT
            ST_SetSRID(
              ST_MakePoint(
                ${origin.longitude}::double precision,
                ${origin.latitude}::double precision
              ),
              4326
            )::geography AS point
        )

        SELECT
          dp.id,
          dp."bloodGroup"::text AS "bloodGroup",
          p.city,

          ST_Distance(
            dl.location,
            origin.point
          ) AS "distanceMeters",

          (
            ROUND(
              ST_Y(dl.location::geometry)::numeric / 0.01
            ) * 0.01
          )::double precision AS "mapLatitude",

          (
            ROUND(
              ST_X(dl.location::geometry)::numeric / 0.01
            ) * 0.01
          )::double precision AS "mapLongitude"

        FROM donor_profiles AS dp

        INNER JOIN donor_locations AS dl
          ON dl."donorProfileId" = dp.id

        INNER JOIN profiles AS p
          ON p."userId" = dp."userId"

        CROSS JOIN search_origin AS origin

        WHERE dp."isAvailable" = TRUE

        AND dp."userId" <> ${userId}::uuid

        AND dp."bloodGroup"::text IN (
          ${Prisma.join(compatibleGroups)}
        )

        AND ST_DWithin(
          dl.location,
          origin.point,
          ${radiusMeters}::double precision
        )

      `;

    const topK = new TopK<RankedNearbyDonor>(
      input.limit,
      compareNearbyDonors
    );

    for (const candidate of candidates) {
      const rankedCandidate = rankNearbyDonor(
        candidate,
        input.bloodGroup
      );

      topK.add(rankedCandidate);
    }

    const rankedDonors = topK.results();

    const donors = rankedDonors.map(
      ({
        distanceMeters,
        mapLatitude,
        mapLongitude,
        ...donor
      }) => ({
        ...donor,
        distanceBand: getDistanceBand(distanceMeters),
      })
    );

    const mapMarkers = rankedDonors.map((donor) => ({
      bloodGroup: donor.bloodGroup,
      latitude: donor.mapLatitude,
      longitude: donor.mapLongitude,
    }));

    return {
      donors,
      mapMarkers,
      metadata: {
        requestedBloodGroup: input.bloodGroup,
        compatibleBloodGroups: compatibleGroups,
        radiusKm: input.radiusKm,
        returned: donors.length,
        limit: input.limit,
      },
    };
  },
};