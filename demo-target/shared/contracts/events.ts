import type { PharmacyId } from './pharmacy';

export const REQUEST_SUBMITTED = 'RequestSubmitted' as const;

/**
 * Emitted after a request is submitted, its status updated and the audit written.
 * Consumers (notification, reporting) key off `targetPharmacyId`.
 *
 * @rule BR-05
 */
export interface RequestSubmittedEvent {
  type: typeof REQUEST_SUBMITTED;
  requestId: string;
  targetPharmacyId: PharmacyId;
  submittedBy: string;
  submittedAt: string;
}

export type DomainEvent = RequestSubmittedEvent;
