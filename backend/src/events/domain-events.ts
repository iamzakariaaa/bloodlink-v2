import { EventEmitter } from "node:events";

import type {
  DomainEventMap,
  DomainEventName,
  DomainEventHandler,
} from "./domain-events.types.js";

class DomainEventBus {
  private readonly emitter =
    new EventEmitter();

  // REGISTER AN EVENT SUBSCRIBER
  subscribe<K extends DomainEventName>(
    event: K,
    handler: DomainEventHandler<K>
  ): () => void {
    const listener = (
      payload: DomainEventMap[K]
    ): void => {
      void Promise.resolve()
        .then(() => handler(payload))
        .catch((error) => {
          console.error(
            `Domain event handler failed: ${event}`,
            error
          );
        });
    };

    this.emitter.on(
      event,
      listener
    );

    // RETURN AN UNSUBSCRIBE FUNCTION
    return () => {
      this.emitter.off(
        event,
        listener
      );
    };
  }

  // PUBLISH A DOMAIN EVENT
  publish<K extends DomainEventName>(
    event: K,
    payload: DomainEventMap[K]
  ): void {
    this.emitter.emit(
      event,
      payload
    );
  }

  // USEFUL FOR DEBUGGING
  listenerCount(
    event: DomainEventName
  ): number {
    return this.emitter.listenerCount(event);
  }
}

// SHARED EVENT BUS INSTANCE
export const domainEvents =
  new DomainEventBus();