import type { RequestSubmittedEvent } from '../../shared/contracts/events';
import { REQUEST_SUBMITTED } from '../../shared/contracts/events';
import type { PharmacyId, RegionId } from '../../shared/contracts/pharmacy';
import type { EventBus } from '../../shared/runtime/eventBus';
import { resolvePharmacyRegion } from '../pharmacy-directory/regionLookup';

export interface SubmittedRequestFact {
  requestId: string;
  targetPharmacyId: PharmacyId;
  submittedAt: string;
}

export interface RegionalReportRow {
  regionId: RegionId | 'UNKNOWN';
  pharmacyId: PharmacyId;
  submittedCount: number;
}

/**
 * Groups submitted requests by target pharmacy and its region. Rows are sorted
 * by region, then pharmacy, so reports are deterministic.
 *
 * @rule BR-07
 */
export function aggregateRequests(facts: readonly SubmittedRequestFact[]): RegionalReportRow[] {
  const counts = new Map<PharmacyId, number>();
  for (const fact of facts) counts.set(fact.targetPharmacyId, (counts.get(fact.targetPharmacyId) ?? 0) + 1);

  return [...counts.entries()]
    .map(([pharmacyId, submittedCount]) => ({
      regionId: resolvePharmacyRegion(pharmacyId) ?? ('UNKNOWN' as const),
      pharmacyId,
      submittedCount,
    }))
    .sort((a, b) => a.regionId.localeCompare(b.regionId) || a.pharmacyId.localeCompare(b.pharmacyId));
}

/** Projects a RequestSubmitted event into a reporting fact. */
export function recordSubmittedRequest(event: RequestSubmittedEvent): SubmittedRequestFact {
  return { requestId: event.requestId, targetPharmacyId: event.targetPharmacyId, submittedAt: event.submittedAt };
}

/** Consumer of RequestSubmitted: appends a reporting fact for each submission. */
export function subscribeReportingProjection(bus: EventBus, facts: SubmittedRequestFact[]): () => void {
  return bus.subscribe(REQUEST_SUBMITTED, (event) => facts.push(recordSubmittedRequest(event)));
}
