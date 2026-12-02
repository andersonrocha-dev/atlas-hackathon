import type { AuditRecord } from '../../shared/contracts/audit';

/** Append-only audit storage port. */
export interface AuditStore {
  append(record: AuditRecord): void;
  all(): readonly AuditRecord[];
}

export function createInMemoryAuditStore(): AuditStore {
  const records: AuditRecord[] = [];
  return {
    append: (record) => {
      records.push(Object.freeze({ ...record }));
    },
    all: () => [...records],
  };
}
