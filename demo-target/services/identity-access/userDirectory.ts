import type { Actor } from '../../shared/contracts/roles';

/** Synthetic users (fictional ids only, spec §4.4). */
export const USERS: readonly Actor[] = [
  { userId: 'U-EMP-101', displayName: 'Demo Employee 101', role: 'EMPLOYEE', homePharmacyId: 'PH-101' },
  { userId: 'U-EMP-102', displayName: 'Demo Employee 102', role: 'EMPLOYEE', homePharmacyId: 'PH-102' },
  { userId: 'U-EMP-201', displayName: 'Demo Employee 201', role: 'EMPLOYEE', homePharmacyId: 'PH-201' },
  {
    userId: 'U-RADM-NORTH',
    displayName: 'Demo Regional Admin North',
    role: 'REGIONAL_ADMIN',
    homePharmacyId: 'PH-101',
    assignedRegionId: 'NORTH-DEMO',
  },
  {
    userId: 'U-RADM-SOUTH',
    displayName: 'Demo Regional Admin South',
    role: 'REGIONAL_ADMIN',
    homePharmacyId: 'PH-201',
    assignedRegionId: 'SOUTH-DEMO',
  },
];

export function findUser(userId: string): Actor | undefined {
  return USERS.find((user) => user.userId === userId);
}
