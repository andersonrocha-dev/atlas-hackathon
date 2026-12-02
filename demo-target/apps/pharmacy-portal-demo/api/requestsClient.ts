import { submitRequestPath, type ApiErrorBody } from '../../../shared/contracts/api';
import type { RequestDTO } from '../../../shared/contracts/request';

export type SubmitResponse = { ok: true; request: RequestDTO } | { ok: false; status: number; error: ApiErrorBody };

/** Calls POST /api/requests/:requestId/submit on the demo gateway. */
export async function submitRequestApi(
  requestId: string,
  fetchImpl: typeof fetch = fetch,
): Promise<SubmitResponse> {
  const response = await fetchImpl(submitRequestPath(requestId), { method: 'POST' });
  const body: unknown = await response.json();
  if (response.ok) return { ok: true, request: body as RequestDTO };
  return { ok: false, status: response.status, error: body as ApiErrorBody };
}
