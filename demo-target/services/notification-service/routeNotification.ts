import type { PharmacyId } from '../../shared/contracts/pharmacy';
import type { RequestSubmittedEvent } from '../../shared/contracts/events';
import { REQUEST_SUBMITTED } from '../../shared/contracts/events';
import type { EventBus } from '../../shared/runtime/eventBus';

export interface PharmacyNotification {
  recipientInbox: string;
  pharmacyId: PharmacyId;
  requestId: string;
  message: string;
}

/** Inbox naming for a pharmacy's operations team (synthetic). */
export function pharmacyInbox(pharmacyId: PharmacyId): string {
  return `inbox:${pharmacyId}:operations`;
}

/**
 * Routes a submission notification to the request's target pharmacy. The
 * submitter's home pharmacy is deliberately not consulted.
 *
 * @rule BR-05
 */
export function routeNotification(event: RequestSubmittedEvent): PharmacyNotification {
  return {
    recipientInbox: pharmacyInbox(event.targetPharmacyId),
    pharmacyId: event.targetPharmacyId,
    requestId: event.requestId,
    message: `Request ${event.requestId} was submitted for ${event.targetPharmacyId}.`,
  };
}

/** Consumer of RequestSubmitted: routes and delivers each notification. */
export function subscribeNotificationRouter(
  bus: EventBus,
  deliver: (notification: PharmacyNotification) => void,
): () => void {
  return bus.subscribe(REQUEST_SUBMITTED, (event) => deliver(routeNotification(event)));
}
