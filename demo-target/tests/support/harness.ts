import type { Actor } from '../../shared/contracts/roles';
import { createEventBus } from '../../shared/runtime/eventBus';
import { createInMemoryAuditStore } from '../../services/audit-service/auditStore';
import { createAuditWriter } from '../../services/audit-service/writeAuditEvent';
import { findUser } from '../../services/identity-access/userDirectory';
import { createInMemoryRequestRepository } from '../../services/request-service/requestRepository';
import type { SubmitRequestDeps } from '../../services/request-service/submitRequest';

export const FIXED_NOW = new Date('2026-11-15T10:00:00.000Z');

export function user(userId: string): Actor {
  const actor = findUser(userId);
  if (!actor) throw new Error(`unknown synthetic user ${userId}`);
  return actor;
}

/** Fresh, isolated dependencies for one test. */
export function createHarness() {
  const repository = createInMemoryRequestRepository();
  const auditStore = createInMemoryAuditStore();
  const eventBus = createEventBus();
  const deps: SubmitRequestDeps = {
    repository,
    writeAudit: createAuditWriter(auditStore),
    eventBus,
    now: () => FIXED_NOW,
  };
  return { deps, repository, auditStore, eventBus };
}
