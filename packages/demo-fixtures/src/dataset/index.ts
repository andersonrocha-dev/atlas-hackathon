import {
  NEGATIVE_PHARMACIES,
  NEGATIVE_REQUESTS,
  PHARMACIES,
  REGIONS,
  SEED_REQUESTS,
  USERS,
} from './entities';
import {
  DATASET_SEED,
  deriveAuditEvents,
  deriveNotifications,
  deriveReportingAggregates,
  generateHistoricalRequests,
} from './history';
import type { Dataset } from './types';

export const DATASET_NOTICE =
  'SYNTHETIC demo data for the fictional Pharmacy Operations Portal. All identifiers, names, ' +
  'timestamps and volumes are invented. It does not describe CVS operations, people, pharmacies ' +
  'or policy, and contains no personal or health data.';

function deepFreeze<T>(value: T): T {
  if (value && typeof value === 'object') {
    for (const child of Object.values(value)) deepFreeze(child);
    Object.freeze(value);
  }
  return value;
}

/**
 * Builds the complete dataset. Pure and deterministic: no clock, no
 * `Math.random()`, no I/O. Returns a deeply frozen object.
 */
export function buildDataset(seed: number = DATASET_SEED): Dataset {
  const clone = <T>(value: T): T => structuredClone(value);
  const regions = clone(REGIONS);
  const pharmacies = clone(PHARMACIES);
  const users = clone(USERS);
  const historical = generateHistoricalRequests(users, pharmacies, seed);
  const requests = [...historical, ...clone(SEED_REQUESTS)];

  return deepFreeze({
    schemaVersion: 1,
    datasetId: 'pharmacy-portal-demo',
    synthetic: true,
    syntheticTimestamps: true,
    notice: DATASET_NOTICE,
    seed,
    regions,
    pharmacies,
    users,
    requests,
    negativeIdentifiers: { pharmacies: clone(NEGATIVE_PHARMACIES), requests: clone(NEGATIVE_REQUESTS) },
    auditEvents: deriveAuditEvents(requests),
    notifications: deriveNotifications(requests),
    reportingAggregates: deriveReportingAggregates(requests, pharmacies),
  });
}

/** Canonical serialization used for `data/dataset.json`. */
export function serializeDataset(dataset: Dataset): string {
  return `${JSON.stringify(dataset, null, 2)}\n`;
}

export * from './types';
export { DATASET_SEED, createPrng } from './history';
