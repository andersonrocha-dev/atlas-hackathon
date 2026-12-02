/** HTTP routes shared by the portal client and the API gateway. */
export const SUBMIT_REQUEST_ROUTE = '/api/requests/:requestId/submit' as const;

export function submitRequestPath(requestId: string): string {
  return SUBMIT_REQUEST_ROUTE.replace(':requestId', encodeURIComponent(requestId));
}

export type SubmitErrorCode = 'NOT_FOUND' | 'INVALID_STATE' | 'FORBIDDEN';

export interface ApiErrorBody {
  error: SubmitErrorCode | 'UNAUTHENTICATED';
  message: string;
}
