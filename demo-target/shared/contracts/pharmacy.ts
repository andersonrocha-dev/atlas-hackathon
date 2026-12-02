/**
 * Pharmacy and region identifiers (synthetic dataset, spec §4.4).
 * All ids are fictional and carry no operational meaning.
 */
export type PharmacyId = string;
export type RegionId = string;

export interface Pharmacy {
  id: PharmacyId;
  name: string;
  regionId: RegionId;
}

export interface Region {
  id: RegionId;
  name: string;
}
