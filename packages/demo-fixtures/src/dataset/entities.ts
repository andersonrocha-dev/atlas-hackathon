/**
 * Hand-authored core entities of the SYNTHETIC dataset (spec §4.4).
 *
 * These must stay identical to the demo-target seed (`directoryData.ts`,
 * `userDirectory.ts`, `SEED_REQUESTS`); `test/code-seam.test.ts` enforces it.
 */
import type {
  DatasetPharmacy,
  DatasetRegion,
  DatasetRequest,
  DatasetUser,
  NegativePharmacy,
  NegativeRequest,
} from './types';

export const REGIONS: DatasetRegion[] = [
  { id: 'NORTH-DEMO', name: 'North Demo Region', synthetic: true },
  { id: 'SOUTH-DEMO', name: 'South Demo Region', synthetic: true },
];

export const PHARMACIES: DatasetPharmacy[] = [
  { id: 'PH-101', name: 'Demo Pharmacy 101', regionId: 'NORTH-DEMO', synthetic: true },
  { id: 'PH-102', name: 'Demo Pharmacy 102', regionId: 'NORTH-DEMO', synthetic: true },
  { id: 'PH-201', name: 'Demo Pharmacy 201', regionId: 'SOUTH-DEMO', synthetic: true },
  { id: 'PH-202', name: 'Demo Pharmacy 202', regionId: 'SOUTH-DEMO', synthetic: true },
];

/**
 * There is no dedicated "unrelated-region" account: each regional admin is the
 * unrelated-region user for the other region's pharmacies (decision for the
 * CVS-DEMO-2841 scenarios; keeps ids identical to the seeded code).
 */
export const USERS: DatasetUser[] = [
  {
    userId: 'U-EMP-101',
    displayName: 'Demo Employee 101',
    role: 'EMPLOYEE',
    homePharmacyId: 'PH-101',
    personas: ['standard-employee'],
    synthetic: true,
  },
  {
    userId: 'U-EMP-102',
    displayName: 'Demo Employee 102',
    role: 'EMPLOYEE',
    homePharmacyId: 'PH-102',
    personas: ['standard-employee'],
    synthetic: true,
  },
  {
    userId: 'U-EMP-201',
    displayName: 'Demo Employee 201',
    role: 'EMPLOYEE',
    homePharmacyId: 'PH-201',
    personas: ['standard-employee'],
    synthetic: true,
  },
  {
    userId: 'U-RADM-NORTH',
    displayName: 'Demo Regional Admin North',
    role: 'REGIONAL_ADMIN',
    homePharmacyId: 'PH-101',
    assignedRegionId: 'NORTH-DEMO',
    personas: ['regional-admin', 'unrelated-region-user:SOUTH-DEMO'],
    synthetic: true,
  },
  {
    userId: 'U-RADM-SOUTH',
    displayName: 'Demo Regional Admin South',
    role: 'REGIONAL_ADMIN',
    homePharmacyId: 'PH-201',
    assignedRegionId: 'SOUTH-DEMO',
    personas: ['regional-admin', 'unrelated-region-user:NORTH-DEMO'],
    synthetic: true,
  },
];

/** Current requests, one-to-one with the demo-target `SEED_REQUESTS`. */
export const SEED_REQUESTS: DatasetRequest[] = [
  {
    id: 'REQ-1001',
    title: 'Restock label printer supplies',
    category: 'SUPPLY_ORDER',
    targetPharmacyId: 'PH-101',
    createdBy: 'U-EMP-101',
    status: 'DRAFT',
    origin: 'seed',
    synthetic: true,
  },
  {
    id: 'REQ-1002',
    title: 'Adjust weekend staffing roster',
    category: 'STAFFING_CHANGE',
    targetPharmacyId: 'PH-102',
    createdBy: 'U-EMP-102',
    status: 'DRAFT',
    origin: 'seed',
    synthetic: true,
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
    origin: 'seed',
    synthetic: true,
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
    origin: 'seed',
    synthetic: true,
  },
  {
    id: 'REQ-1005',
    title: 'Replace break room microwave',
    category: 'FACILITY_MAINTENANCE',
    targetPharmacyId: 'PH-202',
    createdBy: 'U-RADM-SOUTH',
    status: 'DRAFT',
    origin: 'seed',
    synthetic: true,
  },
];

export const NEGATIVE_PHARMACIES: NegativePharmacy[] = [
  {
    id: 'PH-999',
    inDirectory: false,
    purpose: 'Unknown pharmacy. Not in the directory; every check against it must fail closed (BR-03).',
    synthetic: true,
  },
];

export const NEGATIVE_REQUESTS: NegativeRequest[] = [
  {
    id: 'REQ-9001',
    targetPharmacyId: 'PH-999',
    status: 'DRAFT',
    inRepository: false,
    purpose: 'Draft targeting the unknown pharmacy PH-999. Injected by tests only; submission must fail closed.',
    synthetic: true,
  },
];
