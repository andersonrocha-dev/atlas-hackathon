import type { PharmacyId, RegionId } from './pharmacy';

/** Roles known to the Pharmacy Operations Portal (demo). */
export const USER_ROLES = ['EMPLOYEE', 'REGIONAL_ADMIN'] as const;
export type UserRole = (typeof USER_ROLES)[number];

/**
 * The authenticated user on whose behalf the server acts.
 * `assignedRegionId` is set only for regional administrators.
 */
export interface Actor {
  userId: string;
  displayName: string;
  role: UserRole;
  homePharmacyId: PharmacyId;
  assignedRegionId?: RegionId;
}

/** Permission context passed to authorization checks. */
export interface PermissionContext {
  actor: Actor;
  targetPharmacyId: PharmacyId;
}
