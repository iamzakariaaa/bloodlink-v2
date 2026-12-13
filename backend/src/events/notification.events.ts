import { domainEvents } from "./domain-events.js";

import {
  notificationService,
} from "../modules/notification/notification.service.js";

import {
  geographicNotificationService,
} from "../modules/notification/geographic-notification.service.js";

export function registerNotificationEvents(): () => void {
  const unsubscribe: Array<() => void> = [];

  // 1. NEW DONATION RESPONSE
  unsubscribe.push(
    domainEvents.subscribe(
      "donation.response.created",
      async (event) => {
        await notificationService.createNotification({
          userId: event.requesterId,

          type: "DONATION_RESPONSE_CREATED",

          title: "New donation response",

          body:
            "Someone has offered to donate blood.",

          data: {
            requestId: event.requestId,
            responseId: event.responseId,
          },

          dedupKey:
            `response:${event.responseId}:created`,
        });
      }
    )
  );

  // 2. DONATION RESPONSE ACCEPTED
  unsubscribe.push(
    domainEvents.subscribe(
      "donation.response.accepted",
      async (event) => {
        await notificationService.createNotification({
          userId: event.donorId,

          type: "DONATION_RESPONSE_ACCEPTED",

          title: "Donation response accepted",

          body:
            "Your offer to donate blood has been accepted.",

          data: {
            requestId: event.requestId,
            responseId: event.responseId,
          },

          dedupKey:
            `response:${event.responseId}:accepted`,
        });
      }
    )
  );

  // 3. DONATION RESPONSE DECLINED
  unsubscribe.push(
    domainEvents.subscribe(
      "donation.response.declined",
      async (event) => {
        await notificationService.createNotification({
          userId: event.donorId,

          type: "DONATION_RESPONSE_DECLINED",

          title: "Donation response declined",

          body:
            "Your offer to donate blood was declined.",

          data: {
            requestId: event.requestId,
            responseId: event.responseId,
          },

          dedupKey:
            `response:${event.responseId}:declined`,
        });
      }
    )
  );

  // 4. DONATION RESPONSE WITHDRAWN
  unsubscribe.push(
    domainEvents.subscribe(
      "donation.response.withdrawn",
      async (event) => {
        await notificationService.createNotification({
          userId: event.requesterId,

          type: "DONATION_RESPONSE_WITHDRAWN",

          title: "Donation response withdrawn",

          body:
            "A donor has withdrawn their donation response.",

          data: {
            requestId: event.requestId,
            responseId: event.responseId,
          },

          dedupKey:
            `response:${event.responseId}:withdrawn`,
        });
      }
    )
  );

  // 5. BLOOD REQUEST FULFILLED
  unsubscribe.push(
    domainEvents.subscribe(
      "blood.request.fulfilled",
      async (event) => {
        const recipients = new Set(
          event.donorIds
        );

        recipients.delete(
          event.requesterId
        );

        for (const donorId of recipients) {
          try {
            await notificationService.createNotification({
              userId: donorId,

              type: "BLOOD_REQUEST_FULFILLED",

              title: "Blood request fulfilled",

              body:
                "A blood request you supported has been fulfilled.",

              data: {
                requestId: event.requestId,
              },

              dedupKey:
                `request:${event.requestId}:fulfilled`,
            });
          } catch (error) {
            console.error(
              "Fulfilled request notification failed:",
              error
            );
          }
        }
      }
    )
  );

  // 6. BLOOD REQUEST CANCELLED
  unsubscribe.push(
    domainEvents.subscribe(
      "blood.request.cancelled",
      async (event) => {
        const recipients = new Set(
          event.donorIds
        );

        recipients.delete(
          event.requesterId
        );

        for (const donorId of recipients) {
          try {
            await notificationService.createNotification({
              userId: donorId,

              type: "BLOOD_REQUEST_CANCELLED",

              title: "Blood request cancelled",

              body:
                "A blood request you supported has been cancelled.",

              data: {
                requestId: event.requestId,
              },

              dedupKey:
                `request:${event.requestId}:cancelled`,
            });
          } catch (error) {
            console.error(
              "Cancelled request notification failed:",
              error
            );
          }
        }
      }
    )
  );

  // 7. NEARBY BLOOD REQUEST
  unsubscribe.push(
    domainEvents.subscribe(
      "blood.request.created",
      async (event) => {
        await geographicNotificationService
          .notifyNearbyDonors(event.requestId);
      }
    )
  );

  // REMOVE ALL REGISTERED SUBSCRIBERS
  return () => {
    for (const remove of unsubscribe) {
      remove();
    }
  };
}