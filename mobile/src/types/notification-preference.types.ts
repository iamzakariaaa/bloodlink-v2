export interface NotificationPreferences {
  isDonor: boolean;
  nearbyAlertsEnabled: boolean;
}

export interface UpdateNotificationPreferencesInput {
  nearbyAlertsEnabled: boolean;
}