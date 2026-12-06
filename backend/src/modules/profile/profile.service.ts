import { prisma } from "../../config/database.js";
import { AppError } from "../../utils/AppError.js";

import type {
  ProfileInput,
  DonorProfileInput,
} from "./profile.schema.js";

export const profileService = {
  // GET PERSONAL AND DONOR PROFILES
  async getMe(userId: string) {
    const user = await prisma.user.findUnique({
      where: {
        id: userId,
      },
      select: {
        id: true,
        fullName: true,
        email: true,
        createdAt: true,
        profile: true,
        donorProfile: true,
      },
    });

    if (!user) {
      throw new AppError(404, "User not found");
    }

    return {
      ...user,
      isProfileComplete: user.profile !== null,
      isDonor: user.donorProfile !== null,
    };
  },

  // CREATE OR UPDATE PERSONAL PROFILE
  async upsertProfile(
    userId: string,
    input: ProfileInput
  ) {
    return prisma.profile.upsert({
      where: {
        userId,
      },
      create: {
        userId,
        phone: input.phone,
        city: input.city,
      },
      update: {
        phone: input.phone,
        city: input.city,
      },
    });
  },

  // CREATE OR UPDATE DONOR PROFILE
  async upsertDonorProfile(
    userId: string,
    input: DonorProfileInput
  ) {
    const profile = await prisma.profile.findUnique({
      where: {
        userId,
      },
    });

    if (!profile) {
      throw new AppError(
        400,
        "Complete your personal profile first"
      );
    }

    const data = {
      bloodGroup: input.bloodGroup,
      isAvailable: input.isAvailable,
      lastDonationAt: input.lastDonationAt
        ? new Date(
            `${input.lastDonationAt}T00:00:00.000Z`
          )
        : null,
    };

    return prisma.donorProfile.upsert({
      where: {
        userId,
      },
      create: {
        userId,
        ...data,
      },
      update: data,
    });
  },

  // UPDATE DONOR AVAILABILITY
  async updateAvailability(
    userId: string,
    isAvailable: boolean
  ) {
    const result =
      await prisma.donorProfile.updateMany({
        where: {
          userId,
        },
        data: {
          isAvailable,
        },
      });

    if (result.count === 0) {
      throw new AppError(
        404,
        "Donor profile not found"
      );
    }

    return {
      isAvailable,
    };
  },

  // REMOVE DONOR PROFILE
  async removeDonorProfile(userId: string) {
    await prisma.donorProfile.deleteMany({
      where: {
        userId,
      },
    });
  },
};
