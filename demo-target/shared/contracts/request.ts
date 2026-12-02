import type { PharmacyId } from './pharmacy';

/** Administrative request lifecycle. Non-clinical, synthetic. */
export const REQUEST_STATUSES = ['DRAFT', 'SUBMITTED', 'APPROVED'] as const;
export type RequestStatus = (typeof REQUEST_STATUSES)[number];

export type RequestCategory = 'SUPPLY_ORDER' | 'STAFFING_CHANGE' | 'FACILITY_MAINTENANCE';

export interface AdminRequest {
  id: string;
  title: string;
  category: RequestCategory;
  targetPharmacyId: PharmacyId;
  createdBy: string;
  status: RequestStatus;
  submittedBy?: string;
  submittedAt?: string;
}

/** Shape returned by the API to the portal. */
export interface RequestDTO {
  id: string;
  title: string;
  category: RequestCategory;
  targetPharmacyId: PharmacyId;
  status: RequestStatus;
}

export function toRequestDTO(request: AdminRequest): RequestDTO {
  return {
    id: request.id,
    title: request.title,
    category: request.category,
    targetPharmacyId: request.targetPharmacyId,
    status: request.status,
  };
}
