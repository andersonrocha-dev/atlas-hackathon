import type { RequestStatus } from '../../shared/contracts/request';

const ALLOWED_TRANSITIONS: Readonly<Record<RequestStatus, readonly RequestStatus[]>> = {
  DRAFT: ['SUBMITTED'],
  SUBMITTED: ['APPROVED'],
  APPROVED: [],
};

export function canTransition(from: RequestStatus, to: RequestStatus): boolean {
  return ALLOWED_TRANSITIONS[from].includes(to);
}

/**
 * Only drafts can be submitted or edited through the draft editor; submitted
 * and approved requests are read-only on that path.
 *
 * @rule BR-04
 */
export function isSubmittable(status: RequestStatus): boolean {
  return canTransition(status, 'SUBMITTED');
}

/** @rule BR-04 */
export function isEditableDraft(status: RequestStatus): boolean {
  return status === 'DRAFT';
}
