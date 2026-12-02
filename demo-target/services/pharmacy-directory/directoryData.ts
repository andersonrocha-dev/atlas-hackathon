import type { Pharmacy, Region } from '../../shared/contracts/pharmacy';

/** Synthetic directory (spec §4.4): two regions, two pharmacies each. */
export const REGIONS: readonly Region[] = [
  { id: 'NORTH-DEMO', name: 'North Demo Region' },
  { id: 'SOUTH-DEMO', name: 'South Demo Region' },
];

export const PHARMACIES: readonly Pharmacy[] = [
  { id: 'PH-101', name: 'Demo Pharmacy 101', regionId: 'NORTH-DEMO' },
  { id: 'PH-102', name: 'Demo Pharmacy 102', regionId: 'NORTH-DEMO' },
  { id: 'PH-201', name: 'Demo Pharmacy 201', regionId: 'SOUTH-DEMO' },
  { id: 'PH-202', name: 'Demo Pharmacy 202', regionId: 'SOUTH-DEMO' },
];
