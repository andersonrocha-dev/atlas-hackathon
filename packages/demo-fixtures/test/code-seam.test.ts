/**
 * Keeps the fixtures honest against the seeded demo-target code: the dataset
 * must mirror the seed exactly, and each scenario's `baseline` must be what the
 * baseline code actually does.
 */
import { describe, expect, it } from 'vitest';
import { REGIONS, PHARMACIES } from '../../../demo-target/services/pharmacy-directory/directoryData';
import { USERS } from '../../../demo-target/services/identity-access/userDirectory';
import { SEED_REQUESTS } from '../../../demo-target/services/request-service/requestRepository';
import { submitRequest } from '../../../demo-target/services/request-service/submitRequest';
import { canSubmitRequest } from '../../../demo-target/services/identity-access/permissions';
import { routeNotification } from '../../../demo-target/services/notification-service/routeNotification';
import {
  aggregateRequests,
  recordSubmittedRequest,
} from '../../../demo-target/services/reporting-service/aggregateRequests';
import { REQUEST_SUBMITTED, type RequestSubmittedEvent } from '../../../demo-target/shared/contracts/events';
import { createHarness, user } from '../../../demo-target/tests/support/harness';
import { CVS_DEMO_2841_SCENARIOS, buildDataset } from '../src';

const dataset = buildDataset();
const strip = <T extends object>(value: T, ...keys: string[]) =>
  Object.fromEntries(Object.entries(value).filter(([key]) => !keys.includes(key)));

describe('dataset mirrors the demo-target seed', () => {
  it('regions', () => {
    expect(dataset.regions.map((r) => strip(r, 'synthetic'))).toEqual(REGIONS);
  });

  it('pharmacies', () => {
    expect(dataset.pharmacies.map((p) => strip(p, 'synthetic'))).toEqual(PHARMACIES);
  });

  it('users', () => {
    expect(dataset.users.map((u) => strip(u, 'synthetic', 'personas'))).toEqual(USERS);
  });

  it('current requests', () => {
    const seed = dataset.requests.filter((r) => r.origin === 'seed');
    expect(seed.map((r) => strip(r, 'synthetic', 'origin'))).toEqual(SEED_REQUESTS);
  });

  it('negative identifiers are really unknown to the code', () => {
    for (const p of dataset.negativeIdentifiers.pharmacies) {
      expect(PHARMACIES.some((known) => known.id === p.id)).toBe(false);
    }
    for (const r of dataset.negativeIdentifiers.requests) {
      expect(SEED_REQUESTS.some((known) => known.id === r.id)).toBe(false);
    }
  });

  it('historical notifications and aggregates match what the code would produce', () => {
    const facts = dataset.requests
      .filter((r) => r.submittedAt !== undefined)
      .map((r) => {
        const event: RequestSubmittedEvent = {
          type: REQUEST_SUBMITTED,
          requestId: r.id,
          targetPharmacyId: r.targetPharmacyId,
          submittedBy: r.submittedBy!,
          submittedAt: r.submittedAt!,
        };
        const routed = routeNotification(event);
        const stored = dataset.notifications.find((n) => n.requestId === r.id)!;
        expect(strip(stored, 'synthetic', 'occurredAt')).toEqual(routed);
        return recordSubmittedRequest(event);
      });
    const totals = new Map<string, number>();
    for (const row of dataset.reportingAggregates) {
      totals.set(row.pharmacyId, (totals.get(row.pharmacyId) ?? 0) + row.submittedCount);
    }
    for (const row of aggregateRequests(facts)) {
      expect(totals.get(row.pharmacyId)).toBe(row.submittedCount);
      expect(dataset.reportingAggregates.find((a) => a.pharmacyId === row.pharmacyId)?.regionId).toBe(row.regionId);
    }
  });
});

describe('CVS-DEMO-2841 baseline column is what the code does', () => {
  const negative = dataset.negativeIdentifiers.requests;

  it.each(CVS_DEMO_2841_SCENARIOS.rows.map((row) => [row.id, row] as const))('%s', (_, row) => {
    const { deps, repository, auditStore, eventBus } = createHarness();
    // Negative requests are injected the same way the demo-target tests do.
    const injected = negative.find((r) => r.id === row.requestId);
    if (injected) {
      repository.save({
        id: injected.id,
        targetPharmacyId: injected.targetPharmacyId,
        status: injected.status,
        title: 'Synthetic unknown-pharmacy draft',
        category: 'SUPPLY_ORDER',
        createdBy: row.actorId,
      });
    }
    const notifications: unknown[] = [];
    const reported: unknown[] = [];
    eventBus.subscribe(REQUEST_SUBMITTED, (event) => {
      notifications.push(routeNotification(event));
      reported.push(...aggregateRequests([recordSubmittedRequest(event)]));
    });

    const actor = user(row.actorId);
    const result = submitRequest(deps, { actor, requestId: row.requestId });
    const { baseline } = row;

    if (baseline.submission === 'ALLOWED') {
      expect(result.ok).toBe(true);
      expect(canSubmitRequest(actor, row.targetPharmacyId)).toBe(true);
      const [audit] = auditStore.all();
      expect({ actorId: audit?.actorId, targetPharmacyId: audit?.targetPharmacyId }).toEqual(baseline.audit);
      expect(notifications).toEqual([expect.objectContaining({ recipientInbox: baseline.notificationInbox })]);
      expect(reported).toEqual([expect.objectContaining(baseline.reporting)]);
    } else {
      expect(result).toEqual({ ok: false, error: baseline.submission });
      if (baseline.submission === 'FORBIDDEN') expect(canSubmitRequest(actor, row.targetPharmacyId)).toBe(false);
      // A rejected submission has no side effects.
      expect(auditStore.all()).toHaveLength(0);
      expect(notifications).toHaveLength(0);
      expect(repository.findById(row.requestId)?.status).toBe(row.requestState);
    }
  });

  it('delegated rows are denied today, which is exactly what CVS-DEMO-2841 changes', () => {
    const changed = CVS_DEMO_2841_SCENARIOS.rows.filter((r) => r.changes && r.kind === 'submission');
    expect(changed.length).toBeGreaterThan(0);
    for (const row of changed) expect(row.baseline.submission).toBe('FORBIDDEN');
  });
});
