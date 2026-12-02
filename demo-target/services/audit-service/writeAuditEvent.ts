import type { AuditEvent, AuditRecord } from '../../shared/contracts/audit';
import type { AuditStore } from './auditStore';

export type AuditWriter = (event: Omit<AuditEvent, 'auditId'>) => AuditRecord;

/**
 * Serializes an audit event into the persisted record. Only the fields of the
 * existing contract are copied; anything else on the input is dropped.
 *
 * @rule BR-06
 */
export function toAuditRecord(event: AuditEvent): AuditRecord {
  return {
    schemaVersion: 1,
    auditId: event.auditId,
    action: event.action,
    actorId: event.actorId,
    targetPharmacyId: event.targetPharmacyId,
    requestId: event.requestId,
    occurredAt: event.occurredAt,
  };
}

/**
 * Creates the writer used by the request service. Audit ids are sequential so
 * runs are deterministic.
 *
 * @rule BR-06
 */
export function createAuditWriter(store: AuditStore): AuditWriter {
  let sequence = store.all().length;
  return (event) => {
    sequence += 1;
    const record = toAuditRecord({ ...event, auditId: `AUD-${String(sequence).padStart(4, '0')}` });
    store.append(record);
    return record;
  };
}
