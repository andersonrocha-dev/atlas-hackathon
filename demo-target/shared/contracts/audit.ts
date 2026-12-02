import type { PharmacyId } from './pharmacy';

export type AuditAction = 'REQUEST_SUBMITTED';

/**
 * Administrative audit record written for every successful submission.
 *
 * Records who acted (`actorId`), which pharmacy the action targeted
 * (`targetPharmacyId`) and what was done (`action`). There is no attribute
 * describing on whose behalf the actor acted; the contract assumes the actor
 * submits for their own pharmacy.
 *
 * @rule BR-06
 */
export interface AuditEvent {
  auditId: string;
  action: AuditAction;
  actorId: string;
  targetPharmacyId: PharmacyId;
  requestId: string;
  occurredAt: string;
}

/** Serialized form persisted by the audit service. Field order is part of the contract. */
export type AuditRecord = Readonly<AuditEvent> & { schemaVersion: 1 };
