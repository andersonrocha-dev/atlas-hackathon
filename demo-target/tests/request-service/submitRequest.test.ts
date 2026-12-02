import { describe, expect, it } from 'vitest';
import type { DomainEvent } from '../../shared/contracts/events';
import { submitRequest } from '../../services/request-service/submitRequest';
import { createInMemoryRequestRepository } from '../../services/request-service/requestRepository';
import { createHarness, FIXED_NOW, user } from '../support/harness';

describe('submitRequest', () => {
  it('submits an employee draft for the home pharmacy: status, audit, then event', () => {
    const { deps, repository, auditStore, eventBus } = createHarness();
    const steps: string[] = [];
    const save = repository.save;
    repository.save = (request) => {
      steps.push('status');
      save(request);
    };
    const writeAudit = deps.writeAudit;
    deps.writeAudit = (event) => {
      steps.push('audit');
      return writeAudit(event);
    };
    const events: DomainEvent[] = [];
    eventBus.subscribe('RequestSubmitted', (event) => {
      steps.push('event');
      events.push(event);
    });

    const result = submitRequest(deps, { actor: user('U-EMP-101'), requestId: 'REQ-1001' });

    expect(result).toMatchObject({ ok: true, request: { id: 'REQ-1001', status: 'SUBMITTED' } });
    expect(steps).toEqual(['status', 'audit', 'event']);
    expect(repository.findById('REQ-1001')?.status).toBe('SUBMITTED');
    expect(auditStore.all()).toEqual([
      {
        schemaVersion: 1,
        auditId: 'AUD-0001',
        action: 'REQUEST_SUBMITTED',
        actorId: 'U-EMP-101',
        targetPharmacyId: 'PH-101',
        requestId: 'REQ-1001',
        occurredAt: FIXED_NOW.toISOString(),
      },
    ]);
    expect(events).toEqual([
      {
        type: 'RequestSubmitted',
        requestId: 'REQ-1001',
        targetPharmacyId: 'PH-101',
        submittedBy: 'U-EMP-101',
        submittedAt: FIXED_NOW.toISOString(),
      },
    ]);
  });

  it('rejects a request that is already submitted', () => {
    const { deps, auditStore } = createHarness();
    const result = submitRequest(deps, { actor: user('U-EMP-101'), requestId: 'REQ-1003' });
    expect(result).toEqual({ ok: false, error: 'INVALID_STATE' });
    expect(auditStore.all()).toHaveLength(0);
  });

  it('rejects submitting the same draft twice', () => {
    const { deps } = createHarness();
    const actor = user('U-EMP-101');
    expect(submitRequest(deps, { actor, requestId: 'REQ-1001' }).ok).toBe(true);
    expect(submitRequest(deps, { actor, requestId: 'REQ-1001' })).toEqual({ ok: false, error: 'INVALID_STATE' });
  });

  it('denies an employee submitting for another pharmacy, with no side effects', () => {
    const { deps, repository, auditStore, eventBus } = createHarness();
    const events: DomainEvent[] = [];
    eventBus.subscribe('RequestSubmitted', (event) => events.push(event));

    const result = submitRequest(deps, { actor: user('U-EMP-101'), requestId: 'REQ-1002' });

    expect(result).toEqual({ ok: false, error: 'FORBIDDEN' });
    expect(repository.findById('REQ-1002')?.status).toBe('DRAFT');
    expect(auditStore.all()).toHaveLength(0);
    expect(events).toHaveLength(0);
  });

  it('denies a draft whose target pharmacy is unknown (fails closed)', () => {
    const { deps } = createHarness();
    deps.repository = createInMemoryRequestRepository([
      {
        id: 'REQ-9001',
        title: 'Orphaned draft',
        category: 'SUPPLY_ORDER',
        targetPharmacyId: 'PH-999',
        createdBy: 'U-EMP-101',
        status: 'DRAFT',
      },
    ]);
    const result = submitRequest(deps, { actor: user('U-EMP-101'), requestId: 'REQ-9001' });
    expect(result).toEqual({ ok: false, error: 'FORBIDDEN' });
  });

  it('returns NOT_FOUND for a missing request', () => {
    const { deps } = createHarness();
    expect(submitRequest(deps, { actor: user('U-EMP-101'), requestId: 'REQ-0000' })).toEqual({
      ok: false,
      error: 'NOT_FOUND',
    });
  });
});
