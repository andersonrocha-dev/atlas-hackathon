import { describe, expect, it } from 'vitest';
import {
  aggregateRequests,
  subscribeReportingProjection,
  type SubmittedRequestFact,
} from '../../services/reporting-service/aggregateRequests';
import { submitRequest } from '../../services/request-service/submitRequest';
import { createHarness, user } from '../support/harness';

describe('aggregateRequests', () => {
  it('groups submitted requests by target pharmacy and region, sorted', () => {
    const rows = aggregateRequests([
      { requestId: 'REQ-1', targetPharmacyId: 'PH-201', submittedAt: '2026-11-01T00:00:00.000Z' },
      { requestId: 'REQ-2', targetPharmacyId: 'PH-101', submittedAt: '2026-11-02T00:00:00.000Z' },
      { requestId: 'REQ-3', targetPharmacyId: 'PH-101', submittedAt: '2026-11-03T00:00:00.000Z' },
    ]);
    expect(rows).toEqual([
      { regionId: 'NORTH-DEMO', pharmacyId: 'PH-101', submittedCount: 2 },
      { regionId: 'SOUTH-DEMO', pharmacyId: 'PH-201', submittedCount: 1 },
    ]);
  });

  it('reports an unknown pharmacy under UNKNOWN rather than guessing a region', () => {
    expect(aggregateRequests([{ requestId: 'REQ-1', targetPharmacyId: 'PH-999', submittedAt: '2026-11-01T00:00:00.000Z' }])).toEqual([
      { regionId: 'UNKNOWN', pharmacyId: 'PH-999', submittedCount: 1 },
    ]);
  });

  it('records employee submissions against the target pharmacy', () => {
    const { deps, eventBus } = createHarness();
    const facts: SubmittedRequestFact[] = [];
    subscribeReportingProjection(eventBus, facts);

    submitRequest(deps, { actor: user('U-EMP-101'), requestId: 'REQ-1001' });

    expect(aggregateRequests(facts)).toEqual([{ regionId: 'NORTH-DEMO', pharmacyId: 'PH-101', submittedCount: 1 }]);
  });
});
