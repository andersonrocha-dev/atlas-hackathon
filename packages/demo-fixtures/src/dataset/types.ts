/**
 * Shapes of the SYNTHETIC demo dataset.
 *
 * Entity fields mirror the demo-target contracts (`shared/contracts/*`,
 * `AuditRecord`, `PharmacyNotification`, `RegionalReportRow`) so fixtures can be
 * fed to the baseline code unchanged. Every entry adds `synthetic: true`.
 */

export type RegionId = 'NORTH-DEMO' | 'SOUTH-DEMO';
export type UserRole = 'EMPLOYEE' | 'REGIONAL_ADMIN';
export type RequestStatus = 'DRAFT' | 'SUBMITTED' | 'APPROVED';
export type RequestCategory = 'SUPPLY_ORDER' | 'STAFFING_CHANGE' | 'FACILITY_MAINTENANCE';

/**
 * Persona tags used by tickets and scenario tables. `unrelated-region-user:<REGION>`
 * marks a user whose authorized region is not `<REGION>`; it is a role a user
 * plays relative to a target, not a separate account.
 */
export type Persona =
  | 'standard-employee'
  | 'regional-admin'
  | 'unrelated-region-user:NORTH-DEMO'
  | 'unrelated-region-user:SOUTH-DEMO';

interface Synthetic {
  synthetic: true;
}

export interface DatasetRegion extends Synthetic {
  id: RegionId;
  name: string;
}

export interface DatasetPharmacy extends Synthetic {
  id: string;
  name: string;
  regionId: RegionId;
}

export interface DatasetUser extends Synthetic {
  userId: string;
  displayName: string;
  role: UserRole;
  homePharmacyId: string;
  assignedRegionId?: RegionId;
  personas: Persona[];
}

export interface DatasetRequest extends Synthetic {
  id: string;
  title: string;
  category: RequestCategory;
  targetPharmacyId: string;
  createdBy: string;
  status: RequestStatus;
  submittedBy?: string;
  submittedAt?: string;
  /** `seed`: mirrors the demo-target repository seed. `historical`: generated history. */
  origin: 'seed' | 'historical';
}

/** Identifiers deliberately absent from the directory/repository, used for fail-closed cases. */
export interface NegativePharmacy extends Synthetic {
  id: string;
  inDirectory: false;
  purpose: string;
}

export interface NegativeRequest extends Synthetic {
  id: string;
  targetPharmacyId: string;
  status: RequestStatus;
  inRepository: false;
  purpose: string;
}

export interface DatasetAuditRecord extends Synthetic {
  schemaVersion: 1;
  auditId: string;
  action: 'REQUEST_SUBMITTED';
  actorId: string;
  targetPharmacyId: string;
  requestId: string;
  occurredAt: string;
}

export interface DatasetNotification extends Synthetic {
  recipientInbox: string;
  pharmacyId: string;
  requestId: string;
  message: string;
  occurredAt: string;
}

export interface DatasetReportingAggregate extends Synthetic {
  /** Calendar month, `YYYY-MM`. */
  period: string;
  regionId: RegionId;
  pharmacyId: string;
  submittedCount: number;
}

export interface Dataset {
  schemaVersion: 1;
  datasetId: string;
  synthetic: true;
  syntheticTimestamps: true;
  notice: string;
  seed: number;
  regions: DatasetRegion[];
  pharmacies: DatasetPharmacy[];
  users: DatasetUser[];
  requests: DatasetRequest[];
  negativeIdentifiers: { pharmacies: NegativePharmacy[]; requests: NegativeRequest[] };
  auditEvents: DatasetAuditRecord[];
  notifications: DatasetNotification[];
  reportingAggregates: DatasetReportingAggregate[];
}
