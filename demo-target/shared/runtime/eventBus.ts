import type { DomainEvent } from '../contracts/events';

export type EventHandler<E extends DomainEvent = DomainEvent> = (event: E) => void;

/** Minimal synchronous in-process event bus standing in for a message broker. */
export interface EventBus {
  publish(event: DomainEvent): void;
  subscribe<T extends DomainEvent['type']>(
    type: T,
    handler: EventHandler<Extract<DomainEvent, { type: T }>>,
  ): () => void;
}

export function createEventBus(): EventBus {
  const handlers = new Map<string, Set<EventHandler>>();
  return {
    publish(event) {
      for (const handler of handlers.get(event.type) ?? []) handler(event);
    },
    subscribe(type, handler) {
      const set = handlers.get(type) ?? new Set<EventHandler>();
      set.add(handler as EventHandler);
      handlers.set(type, set);
      return () => set.delete(handler as EventHandler);
    },
  };
}
