import { describe, expect, it } from 'vitest';
import { failedEmptyReport, invalidReportCases, minimalReport } from '../fixtures';
import { assertValidReport, formatIssue, InvalidReportError, validateReport } from '../src';

function issuesOf(input: unknown) {
  const result = validateReport(input);
  if (result.ok) throw new Error('expected the report to be rejected');
  return result.issues;
}

describe('validateReport — valid reports', () => {
  it('accepts the minimal valid report', () => {
    const result = validateReport(minimalReport);
    expect(result.ok ? [] : result.issues).toEqual([]);
  });

  it('accepts an empty failed report so the UI can render a failure state', () => {
    const result = validateReport(failedEmptyReport);
    expect(result.ok ? [] : result.issues).toEqual([]);
    expect(result.ok && result.report.status).toBe('failed');
  });

  it('does not mutate its input', () => {
    const copy = structuredClone(minimalReport);
    validateReport(copy);
    expect(copy).toEqual(minimalReport);
  });
});

describe('validateReport — acceptance criteria', () => {
  const caseNamed = (name: string) => {
    const found = invalidReportCases.find((c) => c.name === name);
    if (!found) throw new Error(`no invalid case named "${name}"`);
    return found.build();
  };

  it('names the finding and the missing node id', () => {
    const [issue, ...rest] = issuesOf(caseNamed('finding references a non-existent node'));
    expect(rest).toEqual([]);
    expect(issue).toMatchObject({
      rule: 'unknown-reference',
      entityType: 'finding',
      entityId: 'f-submission-policy',
      field: 'nodeIds[1]',
    });
    expect(formatIssue(issue!)).toContain('f-submission-policy');
    expect(formatIssue(issue!)).toContain('n-does-not-exist');
  });

  it('names the duplicated id', () => {
    const issues = issuesOf(caseNamed('duplicate id across collections'));
    expect(issues.some((i) => i.rule === 'duplicate-id' && i.entityId === 'n-permissions')).toBe(true);
  });

  it('rejects a plan step cycle', () => {
    const issues = issuesOf(caseNamed('plan step cycle (A depends on B, B depends on A)'));
    expect(issues).toHaveLength(1);
    expect(issues[0]!.rule).toBe('plan-cycle');
    expect(issues[0]!.message).toMatch(/p-confirm-behavior → p-extend-policy → p-confirm-behavior/);
  });

  it('rejects startLine greater than endLine', () => {
    expect(issuesOf(caseNamed('evidence startLine greater than endLine'))).toEqual([
      expect.objectContaining({ rule: 'invalid-line-range', entityId: 'ev-can-submit' }),
    ]);
  });

  it('rejects an unsupported mode value', () => {
    expect(issuesOf(caseNamed('unsupported mode value'))).toEqual([
      expect.objectContaining({ rule: 'schema', entityType: 'report', field: 'mode' }),
    ]);
  });
});

describe('validateReport — every invalid fixture is rejected for its stated reason', () => {
  it.each(invalidReportCases.map((c) => [c.name, c] as const))('%s', (_name, testCase) => {
    const issues = issuesOf(testCase.build());
    const match = issues.find(
      (i) =>
        i.rule === testCase.expected.rule &&
        i.entityType === testCase.expected.entityType &&
        i.entityId === testCase.expected.entityId,
    );
    expect(match, `issues were:\n${issues.map(formatIssue).join('\n')}`).toBeDefined();
    for (const text of testCase.expected.mentions ?? []) {
      expect(formatIssue(match!)).toContain(text);
    }
  });
});

describe('validateReport — untrusted input', () => {
  it.each([null, 'report', 42, [], {}])('rejects %j without throwing', (input) => {
    expect(validateReport(input).ok).toBe(false);
  });

  it('rejects unknown keys instead of silently dropping them', () => {
    const issues = issuesOf({ ...structuredClone(minimalReport), html: '<script>alert(1)</script>' });
    expect(issues[0]).toMatchObject({ rule: 'schema', entityType: 'report' });
  });

  it('labels a schema issue inside a collection with the entity id', () => {
    const report = structuredClone(minimalReport);
    (report.evidence[0] as { startLine: unknown }).startLine = 0;
    expect(issuesOf(report)[0]).toMatchObject({
      rule: 'schema',
      entityType: 'evidence',
      entityId: 'ev-can-submit',
      field: 'startLine',
    });
  });
});

describe('assertValidReport', () => {
  it('returns the typed report when valid', () => {
    expect(assertValidReport(minimalReport).runId).toBe('run-contract-minimal');
  });

  it('throws an InvalidReportError listing every issue', () => {
    const invalid = invalidReportCases[0]!.build();
    expect(() => assertValidReport(invalid)).toThrow(InvalidReportError);
    expect(() => assertValidReport(invalid)).toThrow(/n-does-not-exist/);
  });
});
