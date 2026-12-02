import type { Pharmacy, PharmacyId, RegionId } from '../../shared/contracts/pharmacy';
import { PHARMACIES, REGIONS } from './directoryData';

/** Returns the pharmacy, or `undefined` when the id is not in the directory. */
export function getPharmacy(pharmacyId: PharmacyId): Pharmacy | undefined {
  return PHARMACIES.find((pharmacy) => pharmacy.id === pharmacyId);
}

/**
 * Resolves the region a pharmacy belongs to. Returns `undefined` for an unknown
 * pharmacy or a pharmacy whose region is not registered, so callers can fail closed.
 *
 * @rule BR-03
 */
export function resolvePharmacyRegion(pharmacyId: PharmacyId): RegionId | undefined {
  const pharmacy = getPharmacy(pharmacyId);
  if (!pharmacy) return undefined;
  return REGIONS.some((region) => region.id === pharmacy.regionId) ? pharmacy.regionId : undefined;
}

/** Pharmacies in a region, in directory order. */
export function listPharmaciesInRegion(regionId: RegionId): Pharmacy[] {
  return PHARMACIES.filter((pharmacy) => pharmacy.regionId === regionId);
}
