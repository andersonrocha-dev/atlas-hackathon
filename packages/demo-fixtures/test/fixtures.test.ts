import { formatIssues, validateReport } from '@atlas/analysis-contracts';
import { describe, expect, it } from 'vitest';
import { cvsDemo2841Replay, stateFixtures } from '../src';

function fixture(id: string) {
  const found = stateFixtures.find((f) => f.id === id);
  if (!found) throw new Error(`missing state fixture ${id}`);
  return found.build();
}

describe('CVS-DEMO-2841 replay report', () => {
  it('passes the shared contract validation', () => {
    const result = validateReport(cvsDemo2841Replay);
    if (!result.ok) throw new Error(formatIssues(result.issues));
    expect(result.report.status).toBe('completed');
  });

  it('is labeled as a replay of a synthetic fixture', () => {
    const result = validateReport(cvsDemo2841Replay);
    expect(result.ok && result.report.mode).toBe('replay');
    expect(result.ok && result.report.originalMode).toBe('synthetic-fixture');
  });

  it('keeps the default graph within 8–15 nodes', () => {
    const result = validateReport(cvsDemo2841Replay);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.report.nodes.length).toBeGreaterThanOrEqual(8);
    expect(result.report.nodes.length).toBeLessThanOrEqual(15);
  });
});

describe('state fixtures', () => {
  it('partial variant validates with status partial', () => {
    const result = validateReport(fixture('state-partial'));
    expect(result.ok && result.report.status).toBe('partial');
  });

  it('failed variant validates with status failed and no findings', () => {
    const result = validateReport(fixture('state-failed'));
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.report.status).toBe('failed');
    expect(result.report.findings).toHaveLength(0);
  });

  it('invalid variant is rejected with an unknown-reference issue', () => {
    const result = validateReport(fixture('state-invalid'));
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.issues.map((i) => i.rule)).toContain('unknown-reference');
  });
});
