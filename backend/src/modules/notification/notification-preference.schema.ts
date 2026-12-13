import { z } from "zod";

export const updateNotificationPreferenceSchema =
  z.strictObject({
    nearbyAlertsEnabled: z.boolean(),
  });

export type UpdateNotificationPreferenceInput =
  z.infer<typeof updateNotificationPreferenceSchema>;