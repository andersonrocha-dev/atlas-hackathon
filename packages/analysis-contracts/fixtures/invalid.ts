/**
 * Deliberately invalid reports, each a single mutation of the minimal valid
 * report, with the rule and offending entity the validator must name.
 * Typed loosely on purpose: some cases break the schema itself.
 */
import type { EntityType, ValidationRule } from '../src/issues';
import minimalReport from './valid/minimal-report.json';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type MutableReport = any;

export interface InvalidReportCase {
  name: string;
  build: () => unknown;
  expected: {
    rule: ValidationRule;
    entityType: EntityType;
    entityId: string;
    /** Substrings the formatted message must contain, e.g. the missing id. */
    mentions?: string[];
  };
}

function mutate(change: (report: MutableReport) => void): () => unknown {
  return () => {
    const report: MutableReport = structuredClone(minimalReport);
    change(report);
    return report;
  };
}

export const invalidReportCases: InvalidReportCase[] = [
  {
    name: 'finding references a non-existent node',
    build: mutate((r) => {
      r.findings[0].nodeIds.push('n-does-not-exist');
    }),
    expected: {
      rule: 'unknown-reference',
      entityType: 'finding',
      entityId: 'f-submission-policy',
      mentions: ['n-does-not-exist'],
    },
  },
  {
    name: 'duplicate id across collections',
    build: mutate((r) => {
      r.evidence[1].id = 'n-permissions';
    }),
    expected: { rule: 'duplicate-id', entityType: 'evidence', entityId: 'n-permissions' },
  },
  {
    name: 'duplicate id within a collection',
    build: mutate((r) => {
      r.tests.push({ ...r.tests[0] });
    }),
    expected: { rule: 'duplicate-id', entityType: 'test', entityId: 't-regional-in-region' },
  },
  {
    name: 'plan step cycle (A depends on B, B depends on A)',
    build: mutate((r) => {
      r.plan[0].dependsOn = ['p-extend-policy'];
    }),
    expected: {
      rule: 'plan-cycle',
      entityType: 'planStep',
      entityId: 'p-confirm-behavior',
      mentions: ['p-confirm-behavior', 'p-extend-policy'],
    },
  },
  {
    name: 'plan step depends on itself',
    build: mutate((r) => {
      r.plan[0].dependsOn = ['p-confirm-behavior'];
    }),
    expected: { rule: 'plan-cycle', entityType: 'planStep', entityId: 'p-confirm-behavior' },
  },
  {
    name: 'evidence startLine greater than endLine',
    build: mutate((r) => {
      r.evidence[0].startLine = 20;
      r.evidence[0].endLine = 14;
    }),
    expected: { rule: 'invalid-line-range', entityType: 'evidence', entityId: 'ev-can-submit', mentions: ['20', '14'] },
  },
  {
    name: 'evidence path escapes the fixture root',
    build: mutate((r) => {
      r.evidence[0].path = '../secrets/.env';
    }),
    expected: { rule: 'invalid-evidence-path', entityType: 'evidence', entityId: 'ev-can-submit' },
  },
  {
    name: 'unsupported mode value',
    build: mutate((r) => {
      r.mode = 'synthetic-fixture';
    }),
    expected: { rule: 'schema', entityType: 'report', entityId: 'run-contract-minimal', mentions: ['mode'] },
  },
  {
    name: 'invalid enum value on a finding',
    build: mutate((r) => {
      r.findings[0].severity = 'critical';
    }),
    expected: { rule: 'schema', entityType: 'finding', entityId: 'f-submission-policy', mentions: ['severity'] },
  },
  {
    name: 'synthetic fixture presented as a live run',
    build: mutate((r) => {
      r.mode = 'chiron-live';
    }),
    expected: { rule: 'mode-provenance', entityType: 'report', entityId: 'run-contract-minimal' },
  },
  {
    name: 'replay without originalMode',
    build: mutate((r) => {
      delete r.originalMode;
    }),
    expected: { rule: 'mode-provenance', entityType: 'report', entityId: 'run-contract-minimal' },
  },
  {
    name: 'impact path edge does not connect its neighbouring nodes',
    build: mutate((r) => {
      r.findings[0].paths[0].edgeIds = ['e-submit-imports-permissions', 'e-permissions-enforces-br02'];
    }),
    expected: {
      rule: 'path-discontinuity',
      entityType: 'finding',
      entityId: 'f-submission-policy',
      mentions: ['e-submit-imports-permissions'],
    },
  },
  {
    name: 'impact path walks an edge against its propagation direction',
    build: mutate((r) => {
      r.findings[0].paths[0] = {
        nodeIds: ['n-submit-request', 'n-permissions'],
        edgeIds: ['e-submit-imports-permissions'],
        explanation: 'Wrong way: impact flows from a dependency to its consumer, not back.',
      };
    }),
    expected: { rule: 'path-orientation', entityType: 'finding', entityId: 'f-submission-policy' },
  },
  {
    name: 'edge targets a non-existent node',
    build: mutate((r) => {
      r.edges[2].target = 'n-ghost';
    }),
    expected: { rule: 'unknown-reference', entityType: 'edge', entityId: 'e-test-covers-permissions', mentions: ['n-ghost'] },
  },
  {
    name: 'test references a non-existent acceptance criterion',
    build: mutate((r) => {
      r.tests[0].acceptanceCriteriaIds = ['ac-missing'];
    }),
    expected: { rule: 'unknown-reference', entityType: 'test', entityId: 't-regional-in-region', mentions: ['ac-missing'] },
  },
  {
    name: 'confirmed finding without evidence',
    build: mutate((r) => {
      r.findings[0].evidenceIds = [];
    }),
    expected: { rule: 'confirmed-without-evidence', entityType: 'finding', entityId: 'f-submission-policy' },
  },
  {
    name: 'event belongs to another run',
    build: mutate((r) => {
      r.events[0].runId = 'run-other';
    }),
    expected: { rule: 'unknown-reference', entityType: 'event', entityId: 'evt-1', mentions: ['run-other'] },
  },
  {
    name: 'duplicate event sequence',
    build: mutate((r) => {
      r.events[1].sequence = 1;
    }),
    expected: { rule: 'duplicate-event-sequence', entityType: 'event', entityId: 'evt-2' },
  },
];
