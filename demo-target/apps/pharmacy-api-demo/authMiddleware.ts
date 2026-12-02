import type { Actor } from '../../shared/contracts/roles';
import { findUser } from '../../services/identity-access/userDirectory';

/** Header carrying the synthetic session's user id (stand-in for a real session). */
export const DEMO_USER_HEADER = 'x-demo-user-id';

export interface HttpRequest {
  method: string;
  path: string;
  params: Record<string, string>;
  headers: Record<string, string | undefined>;
}

/**
 * Resolves the acting user on the server. The actor is never taken from the
 * request body, so the client cannot claim a different role or pharmacy.
 *
 * @rule BR-08
 */
export function resolveActor(request: HttpRequest): Actor | undefined {
  const userId = request.headers[DEMO_USER_HEADER];
  return userId ? findUser(userId) : undefined;
}
