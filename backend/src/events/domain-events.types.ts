export interface DonationResponseEvent {
  requestId: string;
  responseId: string;
  requesterId: string;
  donorId: string;
}

export interface BloodRequestEvent {
  requestId: string;
  requesterId: string;
  donorIds: string[];
}

export interface NotificationCreatedEvent {
  userId: string;
  notificationId: string;
}

export interface NotificationReadEvent {
  userId: string;
}

export interface DomainEventMap {
  "donation.response.created":
    DonationResponseEvent;

  "donation.response.accepted":
    DonationResponseEvent;

  "donation.response.declined":
    DonationResponseEvent;

  "donation.response.withdrawn":
    DonationResponseEvent;

  "blood.request.fulfilled":
    BloodRequestEvent;

  "blood.request.cancelled":
    BloodRequestEvent;
  
  "notification.created":
  NotificationCreatedEvent;

  "notification.read":
    NotificationReadEvent;
  
  "blood.request.created":
    BloodRequestCreatedEvent;
}

export interface BloodRequestCreatedEvent {
  requestId: string;
}

export type DomainEventName = keyof DomainEventMap;

export type DomainEventHandler<K extends DomainEventName> = (
  payload: DomainEventMap[K]) => void | Promise<void>;