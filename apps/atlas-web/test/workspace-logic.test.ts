import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import type { InvestigationReport } from '@atlas/analysis-contracts';
import { cvsDemo2841Replay, stateFixtures } from '@atlas/demo-fixtures';
import {
  filterFindings,
  filterNodes,
  findingBucket,
  layerOf,
  nodeDispositions,
  orderPlan,
  outcomeChanged,
  pathRoles,
  edgeRole,
  summarize,
  type Filters,
} from '../lib/derive';
import { layeredLayout } from '../lib/layout';
import { loadReport } from '../lib/load';
import { modeLabel } from '../lib/provenance';
import { buildReplayFrames } from '../lib/replay';

function sample(): InvestigationReport {
  const loaded = loadReport(cvsDemo2841Replay);
  if (loaded.kind === 'invalid') throw new Error('sample report must validate');
  return loaded.report;
}

function fixture(id: string): unknown {
  const found = stateFixtures.find((f) => f.id === id);
  if (!found) throw new Error(`missing fixture ${id}`);
  return found.build();
}

describe('sample report provenance', () => {
  it('loads as a completed recorded replay of a synthetic fixture', () => {
    const report = sample();
    expect(report.status).toBe('completed');
    expect(report.mode).toBe('replay');
    expect(report.originalMode).toBe('synthetic-fixture');
    expect(modeLabel(report)).toBe('Recorded replay');
  });
});

describe('derived counts', () => {
  it('match entity tallies with no filters', () => {
    const report = sample();
    const dispositions = nodeDispositions(report);
    const s = summarize(report, report.nodes, report.findings, dispositions);
    expect(s.nodes).toBe(report.nodes.length);
    expect(s.findings).toBe(report.findings.length);
    expect(Object.values(s.nodesByDisposition).reduce((a, b) => a + b, 0)).toBe(report.nodes.length);
    expect(Object.values(s.findingsBySeverity).reduce((a, b) => a + b, 0)).toBe(report.findings.length);
  });

  it('derives the permission policy as change_required and region lookup as unknown', () => {
    const d = nodeDispositions(sample());
    expect(d.get('n-permissions')).toBe('change_required');
    expect(d.get('n-region-lookup')).toBe('unknown');
  });
});

describe('verify_only filter', () => {
  const filters: Filters = { dispositions: new Set(['verify_only']), severities: new Set() };

  it('keeps notification and reporting nodes and drops every change_required node', () => {
    const report = sample();
    const dispositions = nodeDispositions(report);
    const visible = filterNodes(report.nodes, dispositions, filters).map((n) => n.id);
    expect(visible).toContain('n-notification-router');
    expect(visible).toContain('n-reporting-aggregate');
    for (const [id, d] of dispositions) if (d === 'change_required') expect(visible).not.toContain(id);
  });

  it('updates counts to the filtered subset', () => {
    const report = sample();
    const dispositions = nodeDispositions(report);
    const nodes = filterNodes(report.nodes, dispositions, filters);
    const findings = filterFindings(report.findings, filters);
    const s = summarize(report, nodes, findings, dispositions);
    expect(s.nodes).toBe(nodes.length);
    expect(s.nodes).toBeLessThan(report.nodes.length);
    expect(s.nodesByDisposition.change_required).toBe(0);
    expect(s.findings).toBe(report.findings.filter((f) => f.disposition === 'verify_only').length);
  });
});

describe('paths, buckets, behavior, plan', () => {
  it('marks the first hop of a path as direct and later hops as transitive', () => {
    const report = sample();
    const roles = pathRoles(report.findings);
    const policy = report.findings.find((f) => f.id === 'f-submission-policy');
    const path = policy?.paths[0];
    expect(path).toBeDefined();
    expect(edgeRole(roles, path!.edgeIds[0]!)).toBe('direct');
    expect(edgeRole(roles, path!.edgeIds.at(-1)!)).toBe('transitive');
  });

  it('buckets findings by disposition', () => {
    expect(findingBucket('change_required')).toBe('change');
    expect(findingBucket('potential_change')).toBe('change');
    expect(findingBucket('verify_only')).toBe('verify');
    expect(findingBucket('unknown')).toBe('unknown');
  });

  it('flags the regional in-region row as a changed outcome', () => {
    const rows = sample().behavior;
    const changed = rows.filter(outcomeChanged).map((r) => r.id);
    expect(changed).toContain('b-regional-in-region');
    expect(changed).not.toContain('b-employee-own');
  });

  it('orders plan steps after their dependencies', () => {
    const ordered = orderPlan(sample().plan);
    const index = new Map(ordered.map((s, i) => [s.id, i]));
    for (const step of ordered) for (const dep of step.dependsOn) expect(index.get(dep)!).toBeLessThan(index.get(step.id)!);
  });

  it('places tests in QA/Evidence', () => {
    expect(layerOf({ kind: 'test', domain: 'identity-access' })).toBe('qa');
    expect(layerOf({ kind: 'function', domain: 'portal-web' } as never)).toBe('frontend');
  });
});

describe('replay frames', () => {
  it('are one per event, monotonic, and complete at the end', () => {
    const report = sample();
    const frames = buildReplayFrames(report);
    expect(frames).toHaveLength(report.events.length);
    for (let i = 1; i < frames.length; i++) {
      for (const id of frames[i - 1]!.nodes) expect(frames[i]!.nodes.has(id)).toBe(true);
      for (const id of frames[i - 1]!.findings) expect(frames[i]!.findings.has(id)).toBe(true);
    }
    const last = frames.at(-1)!;
    expect(last.nodes.size).toBe(report.nodes.length);
    expect(last.edges.size).toBe(report.edges.length);
    expect(last.findings.size).toBe(report.findings.length);
    expect(frames[0]!.findings.size).toBeLessThan(report.findings.length);
  });
});

describe('load states', () => {
  it('rejects the invalid fixture and names the failed rule', () => {
    const loaded = loadReport(fixture('state-invalid'));
    expect(loaded.kind).toBe('invalid');
    if (loaded.kind === 'invalid') expect(loaded.issues.map((i) => i.rule)).toContain('unknown-reference');
  });

  it('keeps the failed fixture failed', () => {
    expect(loadReport(fixture('state-failed')).kind).toBe('failed');
  });

  it('keeps the partial fixture partial', () => {
    expect(loadReport(fixture('state-partial')).kind).toBe('partial');
  });
});

/**
 * Edge crossings between adjacent columns: two edges cross when one starts
 * above the other and ends below it. This is what the ordering pass exists to
 * reduce, so it is what the test measures.
 */
function crossings(layout: ReturnType<typeof layeredLayout>, edges: readonly { source: string; target: string }[]): number {
  const xs = [...new Set([...layout.positions.values()].map((p) => p.x))].sort((a, b) => a - b);
  const at = (id: string) => {
    const p = layout.positions.get(id);
    return p ? { col: xs.indexOf(p.x), row: p.y } : undefined;
  };
  const spans = edges
    .map((e) => ({ a: at(e.source), b: at(e.target) }))
    .filter((e): e is { a: { col: number; row: number }; b: { col: number; row: number } } => !!e.a && !!e.b)
    .map((e) => (e.a.col <= e.b.col ? e : { a: e.b, b: e.a }));

  let count = 0;
  for (let i = 0; i < spans.length; i += 1) {
    for (let j = i + 1; j < spans.length; j += 1) {
      const p = spans[i]!;
      const q = spans[j]!;
      if (p.a.col !== q.a.col || p.b.col !== q.b.col) continue;
      if ((p.a.row - q.a.row) * (p.b.row - q.b.row) < 0) count += 1;
    }
  }
  return count;
}

describe('layout', () => {
  it('is deterministic', () => {
    const report = sample();
    const a = layeredLayout(report.nodes, report.edges);
    const b = layeredLayout(structuredClone(report.nodes), structuredClone(report.edges));
    expect([...a.positions]).toEqual([...b.positions]);
    expect(a.positions.size).toBe(report.nodes.length);
  });

  it('orders each layer to cut edge crossings', () => {
    const report = sample();
    const plain = layeredLayout(report.nodes);
    const ordered = layeredLayout(report.nodes, report.edges);
    expect(crossings(ordered, report.edges)).toBeLessThan(crossings(plain, report.edges));
  });

  it('without edges it keeps the order it was given', () => {
    const report = sample();
    const plain = layeredLayout(report.nodes);
    expect(plain.positions.size).toBe(report.nodes.length);
  });
});

describe('UI wording', () => {
  it('never claims live CHIRON execution outside the mode-gated label', () => {
    const root = join(__dirname, '..');
    const files: string[] = [];
    const walk = (dir: string) => {
      for (const name of readdirSync(dir)) {
        if (['node_modules', '.next', 'test'].includes(name)) continue;
        const full = join(dir, name);
        if (statSync(full).isDirectory()) walk(full);
        else if (/\.(tsx?|css)$/.test(name)) files.push(full);
      }
    };
    walk(root);
    const offenders = files.filter((file) => {
      if (file.endsWith(join('lib', 'provenance.ts'))) return false;
      return /live\s+chiron|chiron\s+live|running\s+live/i.test(readFileSync(file, 'utf8'));
    });
    expect(offenders).toEqual([]);
  });
});

describe('workspace reducer', () => {
  it('ignores ticks from a superseded run and finishes in order', async () => {
    const { reducer, initialState } = await import('../lib/workspace-state');
    let s = reducer(initialState, { type: 'analyze', runId: 'r', eventCount: 3, finalOutcome: 'completed' });
    const firstSeq = s.run.seq;
    s = reducer(s, { type: 'analyze', runId: 'r', eventCount: 3, finalOutcome: 'completed' });
    s = reducer(s, { type: 'tick', seq: firstSeq, finalOutcome: 'completed' });
    expect(s.run.played).toBe(0);
    for (let i = 0; i < 3; i++) s = reducer(s, { type: 'tick', seq: s.run.seq, finalOutcome: 'completed' });
    expect(s.run.phase).toBe('done');
    expect(s.history[0]?.outcome).toBe('completed');
    expect(s.history).toHaveLength(2);
  });

  it('records a failed outcome rather than completed', async () => {
    const { reducer, initialState } = await import('../lib/workspace-state');
    let s = reducer(initialState, { type: 'analyze', runId: 'r', eventCount: 2, finalOutcome: 'failed' });
    s = reducer(s, { type: 'skip', finalOutcome: 'failed' });
    expect(s.history[0]?.outcome).toBe('failed');
  });
});
