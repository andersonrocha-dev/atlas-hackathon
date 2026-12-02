import type { AdminRequest } from '../../shared/contracts/request';

/** Storage port for administrative requests. */
export interface RequestRepository {
  findById(requestId: string): AdminRequest | undefined;
  save(request: AdminRequest): void;
  list(): AdminRequest[];
}

/** Synthetic seed requests in every lifecycle state (spec §4.4). */
export const SEED_REQUESTS: readonly AdminRequest[] = [
  {
    id: 'REQ-1001',
    title: 'Restock label printer supplies',
    category: 'SUPPLY_ORDER',
    targetPharmacyId: 'PH-101',
    createdBy: 'U-EMP-101',
    status: 'DRAFT',
  },
  {
    id: 'REQ-1002',
    title: 'Adjust weekend staffing roster',
    category: 'STAFFING_CHANGE',
    targetPharmacyId: 'PH-102',
    createdBy: 'U-EMP-102',
    status: 'DRAFT',
  },
  {
    id: 'REQ-1003',
    title: 'Repair stockroom door closer',
    category: 'FACILITY_MAINTENANCE',
    targetPharmacyId: 'PH-101',
    createdBy: 'U-EMP-101',
    status: 'SUBMITTED',
    submittedBy: 'U-EMP-101',
    submittedAt: '2026-11-03T14:20:00.000Z',
  },
  {
    id: 'REQ-1004',
    title: 'Order replacement shelving',
    category: 'SUPPLY_ORDER',
    targetPharmacyId: 'PH-201',
    createdBy: 'U-EMP-201',
    status: 'APPROVED',
    submittedBy: 'U-EMP-201',
    submittedAt: '2026-10-21T09:05:00.000Z',
  },
  {
    id: 'REQ-1005',
    title: 'Replace break room microwave',
    category: 'FACILITY_MAINTENANCE',
    targetPharmacyId: 'PH-202',
    createdBy: 'U-RADM-SOUTH',
    status: 'DRAFT',
  },
];

/** In-memory repository. Each call returns an isolated copy of the seed. */
export function createInMemoryRequestRepository(
  seed: readonly AdminRequest[] = SEED_REQUESTS,
): RequestRepository {
  const rows = new Map(seed.map((request) => [request.id, { ...request }]));
  return {
    findById: (requestId) => {
      const row = rows.get(requestId);
      return row ? { ...row } : undefined;
    },
    save: (request) => {
      rows.set(request.id, { ...request });
    },
    list: () => [...rows.values()].map((row) => ({ ...row })),
  };
}
