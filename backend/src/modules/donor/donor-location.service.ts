import { randomUUID } from "node:crypto";
import { prisma } from "../../config/database.js";
import { AppError } from "../../utils/AppError.js";
import { approximateCoordinates } from "../../utils/location.js";
import type { UpdateLocationInput } from "./donor.schema.js";

type DonorLocationResult = {
  donorProfileId: string;
  latitude: number;
  longitude: number;
  createdAt: Date;
  updatedAt: Date;
};

export const donorLocationService = {
  async upsertLocation(
    userId: string,
    input: UpdateLocationInput
  ) {
    const donorProfile = await prisma.donorProfile.findUnique({
      where: { userId },
      select: { id: true },
    });

    if (!donorProfile) {
      throw new AppError(
        403,
        "You must register as a donor before sharing your location."
      );
    }

    const coordinates = approximateCoordinates(input);
    const id = randomUUID();

    await prisma.$executeRaw`
      INSERT INTO "donor_locations" (
        "id",
        "donorProfileId",
        "location",
        "createdAt",
        "updatedAt"
      )
      VALUES (
        ${id}::uuid,
        ${donorProfile.id}::uuid,
        ST_SetSRID(
          ST_MakePoint(
            ${coordinates.longitude}::double precision,
            ${coordinates.latitude}::double precision
          ),
          4326
        )::geography,
        CURRENT_TIMESTAMP,
        CURRENT_TIMESTAMP
      )
      ON CONFLICT ("donorProfileId")
      DO UPDATE SET
        "location" = EXCLUDED."location",
        "updatedAt" = CURRENT_TIMESTAMP
    `;

    return {
      donorProfileId: donorProfile.id,
      latitude: coordinates.latitude,
      longitude: coordinates.longitude,
    };
  },

  async getLocation(userId: string) {
    const donorProfile = await prisma.donorProfile.findUnique({
      where: { userId },
      select: { id: true },
    });

    if (!donorProfile) {
      throw new AppError(
        403,
        "You are not registered as a donor."
      );
    }

    const locations = await prisma.$queryRaw<DonorLocationResult[]>`
      SELECT
        "donorProfileId",
        ST_Y("location"::geometry) AS latitude,
        ST_X("location"::geometry) AS longitude,
        "createdAt",
        "updatedAt"
      FROM "donor_locations"
      WHERE "donorProfileId" = ${donorProfile.id}::uuid
    `;

    return locations[0] ?? null;
  },

  async removeLocation(userId: string) {
    const donorProfile = await prisma.donorProfile.findUnique({
      where: { userId },
      select: { id: true },
    });

    if (!donorProfile) {
      throw new AppError(
        403,
        "You are not registered as a donor."
      );
    }

    await prisma.$executeRaw`
      DELETE FROM "donor_locations"
      WHERE "donorProfileId" = ${donorProfile.id}::uuid
    `;

    return {
      isLocationShared: false,
    };
  },
};