import { prisma } from "../../config/database.js";
import { Prisma } from "../../generated/prisma/client.js";

import { domainEvents } from "../../events/domain-events.js";

import {
  geographicTargetingService,
} from "./geographic-targeting.service.js";

const MAX_RETRIES = 3;

export const geographicNotificationService = {
  async notifyNearbyDonors(requestId: string) {
    for (
      let attempt = 1;
      attempt <= MAX_RETRIES;
      attempt++
    ) {
      try {
        const notifications =
          await prisma.$transaction(
            async (tx) => {
              // FIND ELIGIBLE RECIPIENTS
              const recipients =
                await geographicTargetingService
                  .findEligibleDonors(
                    requestId,
                    tx
                  );

              if (recipients.length === 0) {
                return [];
              }

              // VERIFY REQUEST IS STILL OPEN
              const request =
                await tx.bloodRequest.findFirst({
                  where: {
                    id: requestId,

                    status: "OPEN",

                    neededBy: {
                      gt: new Date(),
                    },
                  },

                  select: {
                    id: true,
                  },
                });

              if (!request) {
                return [];
              }

              // BULK INSERT NOTIFICATIONS
              return tx.notification.createManyAndReturn({
                data: recipients.map(
                  (recipient) => ({
                    userId: recipient.userId,

                    type: "NEARBY_BLOOD_REQUEST",

                    title: "Nearby blood request",

                    body:
                      "A potentially compatible blood request is available near your registered location.",

                    data: {
                      requestId: request.id,
                    },

                    dedupKey:
                      `request:${request.id}:nearby`,
                  })
                ),

                skipDuplicates: true,

                select: {
                  id: true,
                  userId: true,
                },
              });
            },

            {
              isolationLevel:
                Prisma.TransactionIsolationLevel
                  .Serializable,
            }
          );

        // PUBLISH ONLY AFTER COMMIT
        for (const notification of notifications) {
          domainEvents.publish(
            "notification.created",
            {
              userId: notification.userId,

              notificationId: notification.id,
            }
          );
        }

        return {
          createdCount: notifications.length,
        };

      } catch (error) {
        const serializationConflict =
          error instanceof
            Prisma.PrismaClientKnownRequestError &&
          error.code === "P2034";

        if (
          serializationConflict &&
          attempt < MAX_RETRIES
        ) {
          continue;
        }

        throw error;
      }
    }

    throw new Error(
      "Geographic notification transaction failed"
    );
  },
};