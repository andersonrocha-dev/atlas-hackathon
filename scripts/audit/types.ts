/**
 * The completion audit as data: every requirement and acceptance criterion of
 * the four scaffold Work Orders, each with the evidence that decides its verdict.
 *
 * The point of making this data rather than prose is that it is re-runnable.
 * Delete a file a Work Order requires, re-run `pnpm check:audit`, and that
 * requirement turns `not_met` and its Work Order's verdict turns `incomplete`.
 */

/** A checkable claim. Anything not checkable is a `note`, which never proves `met`. */
export type Probe =
  /** The path exists in the repository. */
  | { kind: 'file'; path: string }
  /** The path exists and contains this exact text. */
  | { kind: 'contains'; path: string; text: string }
  /** A test with this name exists in the suite. */
  | { kind: 'test'; name: string }
  /** This workspace command exits zero. */
  | { kind: 'command'; run: string }
  /** A commit reachable from HEAD whose subject contains this text. */
  | { kind: 'commit'; subject: string }
  /** Human judgement. Carries no proof on its own: an item with only notes is `not_verifiable`. */
  | { kind: 'note'; text: string };

export type Verdict = 'met' | 'not_met' | 'not_verifiable';

export interface AuditItem {
  id: string;
  text: string;
  evidence: Probe[];
  /**
   * Set when the item is known not to be satisfiable by evidence — the reason is
   * reported instead of a probe result. Used for the delivery requirements that
   * ask for commits which do not exist.
   */
  knownVerdict?: { verdict: Exclude<Verdict, 'met'>; because: string };
}

export interface WorkOrderAudit {
  id: string;
  shortId: string;
  title: string;
  requirements: AuditItem[];
  acceptanceCriteria: AuditItem[];
}

export const file = (path: string): Probe => ({ kind: 'file', path });
export const contains = (path: string, text: string): Probe => ({ kind: 'contains', path, text });
export const test = (name: string): Probe => ({ kind: 'test', name });
export const command = (run: string): Probe => ({ kind: 'command', run });
export const commit = (subject: string): Probe => ({ kind: 'commit', subject });
export const note = (text: string): Probe => ({ kind: 'note', text });

/** The delivery requirement three Work Orders share, and why no evidence can satisfy it. */
export const BASELINE_DELIVERY = {
  verdict: 'not_met',
  because:
    'all of this Work Order\'s output is inside the baseline commit 78398ff, not in a commit on top of it; ' +
    'nothing short of rewriting history or inventing commits could change that, so it stays not met',
} as const;
