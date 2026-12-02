import type { SubmitErrorCode } from '../../shared/contracts/api';
import { REQUEST_SUBMITTED } from '../../shared/contracts/events';
import type { AdminRequest } from '../../shared/contracts/request';
import type { Actor } from '../../shared/contracts/roles';
import type { EventBus } from '../../shared/runtime/eventBus';
import type { AuditWriter } from '../audit-service/writeAuditEvent';
import { canSubmitRequest } from '../identity-access/permissions';
import type { RequestRepository } from './requestRepository';
import { isSubmittable } from './requestPolicy';

export interface SubmitRequestDeps {
  repository: RequestRepository;
  writeAudit: AuditWriter;
  eventBus: EventBus;
  now: () => Date;
}

export interface SubmitRequestInput {
  actor: Actor;
  requestId: string;
}

export type SubmitRequestResult =
  | { ok: true; request: AdminRequest }
  | { ok: false; error: SubmitErrorCode };

/**
 * Submits a draft administrative request.
 *
 * Order matters: validate state, authorize, update status, write audit, emit
 * RequestSubmitted. Authorization runs before any side effect, and a failed
 * check leaves the repository, the audit log and the event bus untouched.
 * The server is the authority here; UI filtering is not relied upon.
 *
 * @rule BR-04
 * @rule BR-05
 * @rule BR-06
 * @rule BR-08
 */
export function submitRequest(deps: SubmitRequestDeps, input: SubmitRequestInput): SubmitRequestResult {
  const { actor, requestId } = input;

  const request = deps.repository.findById(requestId);
  if (!request) return { ok: false, error: 'NOT_FOUND' };

  // 1. Validate state (BR-04).
  if (!isSubmittable(request.status)) return { ok: false, error: 'INVALID_STATE' };

  // 2. Authorize against the target pharmacy (BR-01, BR-02, BR-03, BR-08).
  if (!canSubmitRequest(actor, request.targetPharmacyId)) return { ok: false, error: 'FORBIDDEN' };

  // 3. Update status.
  const submittedAt = deps.now().toISOString();
  const submitted: AdminRequest = { ...request, status: 'SUBMITTED', submittedBy: actor.userId, submittedAt };
  deps.repository.save(submitted);

  // 4. Write audit (BR-06).
  deps.writeAudit({
    action: 'REQUEST_SUBMITTED',
    actorId: actor.userId,
    targetPharmacyId: submitted.targetPharmacyId,
    requestId: submitted.id,
    occurredAt: submittedAt,
  });

  // 5. Emit RequestSubmitted (BR-05).
  deps.eventBus.publish({
    type: REQUEST_SUBMITTED,
    requestId: submitted.id,
    targetPharmacyId: submitted.targetPharmacyId,
    submittedBy: actor.userId,
    submittedAt,
  });

  return { ok: true, request: submitted };
}
