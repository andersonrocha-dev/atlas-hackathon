/**
 * SYNTHETIC recorded replay of CVS-DEMO-2841 for the Atlas workspace (spec §6.3).
 * `mode: replay`, `originalMode: synthetic-fixture` — no agent and no CHIRON run produced it.
 * Consumers must still pass it through `validateReport`; nothing here is pre-trusted.
 */
import report2841 from '../reports/cvs-demo-2841.replay.json';

export const cvsDemo2841Replay: unknown = report2841;

/** A labeled report variant used to demo the workspace's non-happy states. */
export interface StateFixture {
  id: string;
  label: string;
  description: string;
  build: () => unknown;
}

type Mutable = Record<string, unknown> & {
  runId: string;
  input: { runId: string } & Record<string, unknown>;
  status: string;
  findings: { evidenceIds: string[] }[];
  events: { id: string; runId: string; sequence: number; evidenceIds?: string[]; status?: string; stage?: string; message?: string }[];
  limitations: string[];
  validationWarnings: string[];
};

/** A deep copy under a new run id; the id must change on the input and every event too. */
function variant(runId: string): Mutable {
  const r = structuredClone(report2841) as unknown as Mutable;
  r.runId = runId;
  r.input.runId = runId;
  r.events = r.events.map((e) => ({ ...e, runId }));
  return r;
}

export const stateFixtures: readonly StateFixture[] = [
  {
    id: 'state-partial',
    label: 'Partial replay',
    description: 'Same replay, marked partial: one service could not be traversed.',
    build: () => {
      const r = variant('run-cvs-demo-2841-partial');
      r.status = 'partial';
      r.limitations = [
        ...r.limitations,
        'Synthetic partial variant: reporting-service traversal is marked incomplete; its finding may be missing consumers.',
      ];
      r.validationWarnings = [
        ...r.validationWarnings,
        'Traversal of reporting-service stopped early (synthetic partial variant).',
      ];
      return r;
    },
  },
  {
    id: 'state-failed',
    label: 'Failed replay',
    description: 'A replay whose run failed after dependency traversal; no findings.',
    build: () => {
      const r = variant('run-cvs-demo-2841-failed');
      r.status = 'failed';
      for (const key of ['nodes', 'edges', 'evidence', 'findings', 'tests', 'behavior', 'plan']) r[key] = [];
      const kept = r.events.slice(0, 4).map((e) => ({ ...e, evidenceIds: [] }));
      r.events = [
        ...kept,
        {
          id: 'evt-failed',
          runId: r.runId,
          sequence: 4,
          stage: 'Dependency traversal',
          status: 'failed',
          message: 'Synthetic failure: traversal aborted before findings were produced.',
          evidenceIds: [],
        },
      ];
      return r;
    },
  },
  {
    id: 'state-invalid',
    label: 'Invalid report',
    description: 'A finding cites evidence that does not exist; validation must reject it.',
    build: () => {
      const r = variant('run-cvs-demo-2841-invalid');
      const first = r.findings[0];
      if (first) first.evidenceIds = [...first.evidenceIds, 'ev-does-not-exist'];
      return r;
    },
  },
];
