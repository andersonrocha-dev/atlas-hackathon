import type { PharmacyId } from '../../shared/contracts/pharmacy';
import type { Actor } from '../../shared/contracts/roles';
import { resolvePharmacyRegion } from '../pharmacy-directory/regionLookup';

/**
 * Whether the actor may view requests of `targetPharmacyId`.
 *
 * - Employees see their home pharmacy only (BR-01).
 * - Regional administrators see every pharmacy in their assigned region (BR-02).
 * - Anything outside that scope, or an unknown pharmacy/region, is denied (BR-03).
 *
 * @rule BR-01
 * @rule BR-02
 * @rule BR-03
 */
export function canViewPharmacy(actor: Actor, targetPharmacyId: PharmacyId): boolean {
  const targetRegionId = resolvePharmacyRegion(targetPharmacyId);
  if (!targetRegionId) return false;

  if (actor.homePharmacyId === targetPharmacyId) return true;

  if (actor.role === 'REGIONAL_ADMIN') {
    return actor.assignedRegionId !== undefined && actor.assignedRegionId === targetRegionId;
  }
  return false;
}

/**
 * Whether the actor may submit a request for `targetPharmacyId`.
 *
 * Current policy: every role, including regional administrators, may submit
 * only for their own home pharmacy (BR-01, BR-02). Regional scope widens what a
 * regional administrator can view, not what they can submit. Unknown pharmacies
 * or regions fail closed (BR-03).
 *
 * @rule BR-01
 * @rule BR-02
 * @rule BR-03
 */
export function canSubmitRequest(actor: Actor, targetPharmacyId: PharmacyId): boolean {
  const targetRegionId = resolvePharmacyRegion(targetPharmacyId);
  if (!targetRegionId) return false;

  return actor.homePharmacyId === targetPharmacyId;
}
