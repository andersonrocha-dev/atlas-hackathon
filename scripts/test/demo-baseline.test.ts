/**
 * Baseline behavior of the demo target, verified outside the analyzed root.
 *
 * demo-target/tests is the "existing" suite Atlas analyzes and deliberately has
 * no regional-administrator cases (spec §5.1). These checks pin the current
 * policy the CVS-DEMO-2841 investigation starts from, without adding coverage
 * Atlas would then find.
 */
import { describe, expect, it } from 'vitest';
import { canSubmitRequest, canViewPharmacy } from '@demo/pharmacy-portal/services/identity-access/permissions';
import { findUser } from '@demo/pharmacy-portal/services/identity-access/userDirectory';
import { createInMemoryAuditStore } from '@demo/pharmacy-portal/services/audit-service/auditStore';
import { createAuditWriter } from '@demo/pharmacy-portal/services/audit-service/writeAuditEvent';
import { createInMemoryRequestRepository } from '@demo/pharmacy-portal/services/request-service/requestRepository';
import { submitRequest } from '@demo/pharmacy-portal/services/request-service/submitRequest';
import { createEventBus } from '@demo/pharmacy-portal/shared/runtime/eventBus';

const regionalAdmin = findUser('U-RADM-NORTH')!;

function deps() {
  const auditStore = createInMemoryAuditStore();
  return {
    auditStore,
    deps: {
      repository: createInMemoryRequestRepository(),
      writeAudit: createAuditWriter(auditStore),
      eventBus: createEventBus(),
      now: () => new Date('2026-11-15T10:00:00.000Z'),
    },
  };
}

describe('baseline submission policy — regional administrator (U-RADM-NORTH, home PH-101, NORTH-DEMO)', () => {
  it('can view another pharmacy in the assigned region but not outside it', () => {
    expect(canViewPharmacy(regionalAdmin, 'PH-102')).toBe(true);
    expect(canViewPharmacy(regionalAdmin, 'PH-201')).toBe(false);
  });

  it('is allowed to submit for the home pharmacy', () => {
    expect(canSubmitRequest(regionalAdmin, 'PH-101')).toBe(true);
    expect(submitRequest(deps().deps, { actor: regionalAdmin, requestId: 'REQ-1001' }).ok).toBe(true);
  });

  it('is denied submitting for another pharmacy in the same region', () => {
    const { deps: d, auditStore } = deps();
    expect(canSubmitRequest(regionalAdmin, 'PH-102')).toBe(false);
    expect(submitRequest(d, { actor: regionalAdmin, requestId: 'REQ-1002' })).toEqual({ ok: false, error: 'FORBIDDEN' });
    expect(auditStore.all()).toHaveLength(0);
  });

  it('is denied submitting for a pharmacy in another region', () => {
    expect(canSubmitRequest(regionalAdmin, 'PH-202')).toBe(false);
    expect(submitRequest(deps().deps, { actor: regionalAdmin, requestId: 'REQ-1005' })).toEqual({ ok: false, error: 'FORBIDDEN' });
  });

  it('is denied for an unknown pharmacy', () => {
    expect(canSubmitRequest(regionalAdmin, 'PH-999')).toBe(false);
    expect(canViewPharmacy(regionalAdmin, 'PH-999')).toBe(false);
  });
});
