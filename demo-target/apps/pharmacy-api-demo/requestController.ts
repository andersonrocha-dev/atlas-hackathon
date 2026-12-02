import { SUBMIT_REQUEST_ROUTE, type ApiErrorBody, type SubmitErrorCode } from '../../shared/contracts/api';
import { toRequestDTO, type RequestDTO } from '../../shared/contracts/request';
import { submitRequest, type SubmitRequestDeps } from '../../services/request-service/submitRequest';
import { resolveActor, type HttpRequest } from './authMiddleware';

export interface HttpResponse<B> {
  status: number;
  body: B;
}

const ERROR_STATUS: Readonly<Record<SubmitErrorCode, number>> = {
  NOT_FOUND: 404,
  INVALID_STATE: 409,
  FORBIDDEN: 403,
};

const ERROR_MESSAGE: Readonly<Record<SubmitErrorCode, string>> = {
  NOT_FOUND: 'Request not found.',
  INVALID_STATE: 'Only draft requests can be submitted.',
  FORBIDDEN: 'You are not allowed to submit requests for this pharmacy.',
};

/**
 * POST /api/requests/:requestId/submit
 *
 * Authenticates, calls the request service and maps domain errors to
 * HTTP statuses. Authorization is decided server-side by the request service.
 *
 * @rule BR-08
 */
export function handleSubmitRequest(
  deps: SubmitRequestDeps,
  request: HttpRequest,
): HttpResponse<RequestDTO | ApiErrorBody> {
  const actor = resolveActor(request);
  if (!actor) return { status: 401, body: { error: 'UNAUTHENTICATED', message: 'Sign in required.' } };

  const requestId = request.params.requestId;
  if (!requestId) return { status: 404, body: { error: 'NOT_FOUND', message: ERROR_MESSAGE.NOT_FOUND } };

  const result = submitRequest(deps, { actor, requestId });
  if (!result.ok) {
    return { status: ERROR_STATUS[result.error], body: { error: result.error, message: ERROR_MESSAGE[result.error] } };
  }
  return { status: 200, body: toRequestDTO(result.request) };
}

/** Route table of the demo gateway. */
export const ROUTES = [{ method: 'POST', path: SUBMIT_REQUEST_ROUTE, handler: handleSubmitRequest }] as const;
