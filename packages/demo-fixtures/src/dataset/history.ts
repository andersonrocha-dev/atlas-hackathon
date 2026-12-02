/**
 * Deterministic SYNTHETIC history: archived requests and the audit events,
 * notifications and reporting aggregates they produced.
 *
 * Uses a fixed-seed PRNG only — never `Math.random()` or the clock — so every
 * build produces identical output. History follows the baseline policy: each
 * submission is made by a user whose home pharmacy is the target, so there is no
 * delegated history. No user has PH-202 as home, so PH-202 has no history.
 */
import type {
  DatasetAuditRecord,
  DatasetNotification,
  DatasetPharmacy,
  DatasetReportingAggregate,
  DatasetRequest,
  DatasetUser,
  RequestCategory,
} from './types';

export const DATASET_SEED = 2841;
export const HISTORICAL_REQUEST_COUNT = 24;
/** Synthetic history window: July–October 2026, before the current seed requests. */
const HISTORY_MONTHS = ['2026-07', '2026-08', '2026-09', '2026-10'] as const;

const TITLES: Readonly<Record<RequestCategory, readonly string[]>> = {
  SUPPLY_ORDER: [
    'Restock receipt paper rolls',
    'Order storage bins for back office',
    'Replace label printer ribbons',
    'Order cleaning supplies',
  ],
  STAFFING_CHANGE: [
    'Adjust holiday shift coverage',
    'Swap Saturday opening shift',
    'Add cover for training day',
    'Update on-call rota',
  ],
  FACILITY_MAINTENANCE: [
    'Fix flickering ceiling light',
    'Service front door sensor',
    'Repair staff room sink',
    'Replace worn entrance mat',
  ],
};
const CATEGORIES: readonly RequestCategory[] = ['SUPPLY_ORDER', 'STAFFING_CHANGE', 'FACILITY_MAINTENANCE'];

/** mulberry32: tiny, well-known 32-bit PRNG. Same seed → same sequence. */
export function createPrng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pick<T>(random: () => number, items: readonly T[]): T {
  const item = items[Math.floor(random() * items.length)];
  if (item === undefined) throw new Error('pick from empty list');
  return item;
}

const pad = (value: number, width = 2) => String(value).padStart(width, '0');

export function generateHistoricalRequests(
  users: readonly DatasetUser[],
  pharmacies: readonly DatasetPharmacy[],
  seed: number = DATASET_SEED,
): DatasetRequest[] {
  const random = createPrng(seed);
  // Pharmacies that some user can submit for under the baseline (home pharmacy).
  const eligible = pharmacies.filter((pharmacy) => users.some((u) => u.homePharmacyId === pharmacy.id));

  const drafts = Array.from({ length: HISTORICAL_REQUEST_COUNT }, () => {
    const pharmacy = pick(random, eligible);
    const submitter = pick(
      random,
      users.filter((u) => u.homePharmacyId === pharmacy.id),
    );
    const category = pick(random, CATEGORIES);
    const title = pick(random, TITLES[category]);
    const month = pick(random, HISTORY_MONTHS);
    const day = 1 + Math.floor(random() * 28);
    const hour = 8 + Math.floor(random() * 10);
    const minute = 5 * Math.floor(random() * 12);
    const submittedAt = `${month}-${pad(day)}T${pad(hour)}:${pad(minute)}:00.000Z`;
    return { pharmacy, submitter, category, title, submittedAt };
  });

  // Ids follow submission time so the history reads chronologically.
  drafts.sort((a, b) => a.submittedAt.localeCompare(b.submittedAt));

  return drafts.map((draft, index) => ({
    id: `REQ-${pad(101 + index, 4)}`,
    title: draft.title,
    category: draft.category,
    targetPharmacyId: draft.pharmacy.id,
    createdBy: draft.submitter.userId,
    status: 'APPROVED',
    submittedBy: draft.submitter.userId,
    submittedAt: draft.submittedAt,
    origin: 'historical',
    synthetic: true,
  }));
}

type SubmittedRequest = DatasetRequest & { submittedBy: string; submittedAt: string };

function submittedChronologically(requests: readonly DatasetRequest[]): SubmittedRequest[] {
  return requests
    .filter((r): r is SubmittedRequest => r.submittedBy !== undefined && r.submittedAt !== undefined)
    .sort((a, b) => a.submittedAt.localeCompare(b.submittedAt) || a.id.localeCompare(b.id));
}

/**
 * One `REQUEST_SUBMITTED` audit record per submitted request, in the
 * `AuditRecord` shape. Ids use the `AUD-H` prefix so they never collide with the
 * live writer's `AUD-0001…` sequence.
 */
export function deriveAuditEvents(requests: readonly DatasetRequest[]): DatasetAuditRecord[] {
  return submittedChronologically(requests).map((request, index) => ({
    schemaVersion: 1,
    auditId: `AUD-H${pad(index + 1, 4)}`,
    action: 'REQUEST_SUBMITTED',
    actorId: request.submittedBy,
    targetPharmacyId: request.targetPharmacyId,
    requestId: request.id,
    occurredAt: request.submittedAt,
    synthetic: true,
  }));
}

/** One notification per submission, routed to the target pharmacy (same format as `routeNotification`). */
export function deriveNotifications(requests: readonly DatasetRequest[]): DatasetNotification[] {
  return submittedChronologically(requests).map((request) => ({
    recipientInbox: `inbox:${request.targetPharmacyId}:operations`,
    pharmacyId: request.targetPharmacyId,
    requestId: request.id,
    message: `Request ${request.id} was submitted for ${request.targetPharmacyId}.`,
    occurredAt: request.submittedAt,
    synthetic: true,
  }));
}

/** Monthly submissions per target pharmacy and region, sorted by period, region, pharmacy. */
export function deriveReportingAggregates(
  requests: readonly DatasetRequest[],
  pharmacies: readonly DatasetPharmacy[],
): DatasetReportingAggregate[] {
  const counts = new Map<string, DatasetReportingAggregate>();
  for (const request of submittedChronologically(requests)) {
    const pharmacy = pharmacies.find((p) => p.id === request.targetPharmacyId);
    if (!pharmacy) throw new Error(`history references unknown pharmacy ${request.targetPharmacyId}`);
    const period = request.submittedAt.slice(0, 7);
    const key = `${period}|${pharmacy.regionId}|${pharmacy.id}`;
    const row = counts.get(key);
    if (row) row.submittedCount += 1;
    else counts.set(key, { period, regionId: pharmacy.regionId, pharmacyId: pharmacy.id, submittedCount: 1, synthetic: true });
  }
  return [...counts.values()].sort(
    (a, b) =>
      a.period.localeCompare(b.period) ||
      a.regionId.localeCompare(b.regionId) ||
      a.pharmacyId.localeCompare(b.pharmacyId),
  );
}
