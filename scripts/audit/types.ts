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

/**
 * `accepted` is a waiver, not a pass: the item is not satisfied as worded, and a
 * decision recorded on it stands in for the evidence. It never reads `met`.
 */
export type Verdict = 'met' | 'not_met' | 'not_verifiable' | 'accepted';

export interface AuditItem {
  id: string;
  text: string;
  evidence: Probe[];
  /**
   * Set when the item is known not to be satisfiable by evidence — the reason is
   * reported instead of a probe result. Used for the delivery requirements that
   * ask for commits which do not exist, and for the waiver that now covers them.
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

/**
 * The delivery requirement three Work Orders share, the fact that defeats it,
 * and the decision that was taken instead of manufacturing a delivery record.
 */
export const BASELINE_DELIVERY = {
  verdict: 'accepted',
  because:
    "78398ff is accepted as the delivery of record (decided 2026-12-02, follow-up F-01); no commit on top " +
    "of it carries this Work Order's artifacts, so the item is waived, not met",
} as const;
