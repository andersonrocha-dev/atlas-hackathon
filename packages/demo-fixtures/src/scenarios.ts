/** SYNTHETIC baseline-versus-proposed scenario table for CVS-DEMO-2841. */
import table2841 from '../scenarios/cvs-demo-2841.json';

export type SubmissionOutcome = 'ALLOWED' | 'FORBIDDEN' | 'INVALID_STATE';
export type RegionRelation = 'home-pharmacy' | 'same-region' | 'cross-region' | 'unknown-pharmacy';

/** What the baseline code actually does; checked by executing demo-target. */
export interface BaselineObservation {
  submission: SubmissionOutcome;
  audit?: { actorId: string; targetPharmacyId: string };
  notificationInbox?: string;
  reporting?: { regionId: string; pharmacyId: string };
}

export interface ScenarioRow {
  id: string;
  /** `submission`: authorization/state outcome. `side-effect`: audit, notification, reporting. */
  kind: 'submission' | 'side-effect';
  actorId: string;
  actorRole: 'EMPLOYEE' | 'REGIONAL_ADMIN';
  homePharmacyId: string;
  targetPharmacyId: string;
  regionRelation: RegionRelation;
  requestId: string;
  requestState: 'DRAFT' | 'SUBMITTED' | 'APPROVED';
  currentResult: string;
  expectedResult: string;
  /** True when the proposed behavior differs from the baseline. */
  changes: boolean;
  baseline: BaselineObservation;
  ruleIds: string[];
  acceptanceCriteriaIds: string[];
  note?: string;
  synthetic: true;
}

export interface ScenarioTable {
  synthetic: true;
  notice: string;
  changeRequestId: string;
  rows: ScenarioRow[];
}

export const CVS_DEMO_2841_SCENARIOS = table2841 as ScenarioTable;
