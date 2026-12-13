import { prisma } from "../../config/database.js";
import { AppError } from "../../utils/AppError.js";

export const notificationPreferenceService = {
  async getMine(userId: string) {
    const donor = await prisma.donorProfile.findUnique({
      where: { userId },

      select: {
        nearbyAlertsEnabled: true,
      },
    });

    return {
      isDonor: donor !== null,

      nearbyAlertsEnabled:
        donor?.nearbyAlertsEnabled ?? false,
    };
  },

  async updateMine(
    userId: string,
    nearbyAlertsEnabled: boolean
  ) {
    const result = await prisma.donorProfile.updateMany({
      where: { userId },

      data: {
        nearbyAlertsEnabled,
      },
    });

    if (result.count !== 1) {
      throw new AppError(
        404,
        "Complete your donor profile first"
      );
    }

    return {
      isDonor: true,
      nearbyAlertsEnabled,
    };
  },
};