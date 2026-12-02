import type { EdgeRelation } from './schemas';

/**
 * How impact propagates along each relation (ATLAS_IMPLEMENTATION_SPEC §7.2).
 *
 * Edges point in their semantic direction (e.g. `imports`: consumer → dependency).
 * An impact path walks an edge either:
 * - `forward`: from edge.source to edge.target,
 * - `reverse`: from edge.target to edge.source,
 * - `both`: either way.
 */
export type PropagationDirection = 'forward' | 'reverse' | 'both';

export const RELATION_PROPAGATION: Readonly<Record<EdgeRelation, PropagationDirection>> = {
  // consumer → dependency: a changed dependency impacts its consumers.
  imports: 'reverse',
  calls: 'reverse',
  // implementation → contract: contract → implementation normally; implementation
  // → contract only when contract implications are evidenced.
  implements: 'both',
  // producer → event: a changed producer impacts the event.
  publishes: 'forward',
  // consumer → event: a changed event impacts its consumers.
  consumes: 'reverse',
  // module → rule: a changed rule impacts the enforcing module.
  enforces: 'reverse',
  // test → target: a changed target impacts the tests covering it.
  covers: 'reverse',
  // client → endpoint: a changed endpoint impacts its clients.
  uses_api: 'reverse',
};

/** Whether an impact path may walk `relation` from `from` to `to`, given the edge's endpoints. */
export function allowsTraversal(
  relation: EdgeRelation,
  edge: { source: string; target: string },
  from: string,
  to: string,
): boolean {
  const forward = edge.source === from && edge.target === to;
  const reverse = edge.target === from && edge.source === to;
  switch (RELATION_PROPAGATION[relation]) {
    case 'forward':
      return forward;
    case 'reverse':
      return reverse;
    case 'both':
      return forward || reverse;
  }
}
