import { mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import {
  checkEvidence,
  excerptOf,
  listReportFiles,
  fixtureRevision,
  refillExcerpts,
  sourceLines,
  DEFAULT_FIXTURE_ROOT,
  type EvidenceEntry,
} from '../check-evidence';

const root = DEFAULT_FIXTURE_ROOT;

interface Report {
  input: { repositoryRevision: string };
  evidence: EvidenceEntry[];
}

const reportFiles = listReportFiles();
const reports = reportFiles.map((file) => ({ file, report: JSON.parse(readFileSync(file, 'utf8')) as Report }));
function firstReport(): { file: string; report: Report } {
  const first = reports[0];
  if (!first) throw new Error('no report fixture to check');
  return first;
}

const sample = firstReport();

function mutate(edit: (report: Report) => void): Report {
  const copy = structuredClone(sample.report);
  edit(copy);
  return copy;
}

function entry(report: Report, id: string): EvidenceEntry {
  const found = report.evidence.find((e) => e.id === id);
  if (!found) throw new Error(`fixture evidence ${id} missing`);
  return found;
}

const codes = (report: unknown) => checkEvidence(root, report).map((issue) => issue.code);

describe('sample report evidence', () => {
  it('has at least one report to check', () => {
    expect(reportFiles.length).toBeGreaterThan(0);
  });

  it.each(reports.map(({ file, report }) => [file, report] as const))(
    'every evidence entry of %s resolves and matches the fixture root',
    (_file, report) => {
      expect(checkEvidence(root, report)).toEqual([]);
    },
  );

  it('anchors every entry inside the fixture root with a real line range', () => {
    for (const { report } of reports) {
      for (const e of report.evidence) {
        expect(e.path.startsWith('/')).toBe(false);
        expect(e.path.split('/')).not.toContain('..');
        expect(e.startLine).toBeGreaterThanOrEqual(1);
        expect(e.endLine).toBeGreaterThanOrEqual(e.startLine);
        expect(e.excerpt.length).toBeGreaterThan(0);
      }
    }
  });
});

describe('checkEvidence rejects evidence that does not match the code', () => {
  // The acceptance criterion: tampering with an excerpt must fail the check.
  it('an excerpt changed to text not present in the referenced lines', () => {
    const report = mutate((r) => {
      entry(r, 'ev-can-submit').excerpt = 'export function canSubmitRequest() { return true; }';
    });
    const issues = checkEvidence(root, report);
    expect(issues.map((i) => i.code)).toEqual(['excerpt-mismatch']);
    expect(issues[0]?.evidenceId).toBe('ev-can-submit');
  });

  it('an excerpt that only differs by whitespace', () => {
    const report = mutate((r) => {
      const e = entry(r, 'ev-audit-contract');
      e.excerpt = e.excerpt.replace(/\n/g, '\n ');
    });
    expect(codes(report)).toEqual(['excerpt-mismatch']);
  });

  it('a path that does not exist', () => {
    const report = mutate((r) => {
      entry(r, 'ev-route-notification').path = 'services/notification-service/gone.ts';
    });
    expect(codes(report)).toEqual(['missing-file']);
  });

  it('a line range beyond the end of the file', () => {
    const report = mutate((r) => {
      const e = entry(r, 'ev-region-lookup');
      e.startLine = 9000;
      e.endLine = 9001;
    });
    expect(codes(report)).toEqual(['invalid-range']);
  });

  it('an inverted or non-positive line range', () => {
    expect(
      codes(
        mutate((r) => {
          const e = entry(r, 'ev-br02');
          e.startLine = 28;
          e.endLine = 27;
        }),
      ),
    ).toEqual(['invalid-range']);
    expect(codes(mutate((r) => (entry(r, 'ev-br02').startLine = 0)))).toEqual(['invalid-range']);
  });

  it('absolute paths and parent traversal', () => {
    expect(codes(mutate((r) => (entry(r, 'ev-br06').path = '/etc/hosts')))).toEqual(['path-outside-root']);
    expect(codes(mutate((r) => (entry(r, 'ev-br06').path = '../package.json')))).toEqual(['path-outside-root']);
  });

  it('a duplicated evidence id', () => {
    const report = mutate((r) => r.evidence.push({ ...entry(r, 'ev-br02') }));
    expect(codes(report)).toContain('duplicate-id');
  });

  it('a malformed report or entry', () => {
    expect(codes({ evidence: 'nope' })).toEqual(['invalid-report']);
    expect(codes(null)).toEqual(['invalid-report']);
    expect(codes({ evidence: [{ id: 'ev-x' }] })).toEqual(['invalid-entry']);
  });
});

describe('checkEvidence path safety', () => {
  const sandbox = mkdtempSync(join(tmpdir(), 'atlas-evidence-'));
  afterAll(() => rmSync(sandbox, { recursive: true, force: true }));

  it('rejects a symlink that escapes the fixture root', () => {
    const target = join(root, 'package.json');
    symlinkSync(target, join(sandbox, 'escape.ts'));
    const excerpt = sourceLines(readFileSync(target, 'utf8'))[0] ?? '';
    const issues = checkEvidence(sandbox, {
      evidence: [
        { id: 'ev-x', path: 'escape.ts', startLine: 1, endLine: 1, excerpt, sourceKind: 'static', revision: 'r' },
      ],
    });
    expect(issues.map((i) => i.code)).toEqual(['path-outside-root']);
  });
});

describe('refillExcerpts', () => {
  it('is a no-op on a report that already matches', () => {
    const { refilled } = refillExcerpts(root, sample.report);
    expect(refilled).toEqual([]);
  });

  it('restores a tampered excerpt from the real file', () => {
    const tampered = mutate((r) => (entry(r, 'ev-can-submit').excerpt = 'not the real code'));
    const { report, refilled } = refillExcerpts(root, tampered);
    expect(refilled).toEqual(['ev-can-submit']);
    expect(checkEvidence(root, report)).toEqual([]);
  });

  it('leaves an unresolvable anchor alone instead of guessing', () => {
    const broken = mutate((r) => {
      const e = entry(r, 'ev-can-submit');
      e.path = 'services/identity-access/gone.ts';
      e.excerpt = 'stale';
    });
    const { report, refilled } = refillExcerpts(root, broken);
    expect(refilled).toEqual([]);
    expect(entry(report, 'ev-can-submit').excerpt).toBe('stale');
    expect(codes(report)).toEqual(['missing-file']);
  });
});

describe('excerpt helpers', () => {
  const sandbox = mkdtempSync(join(tmpdir(), 'atlas-lines-'));
  afterAll(() => rmSync(sandbox, { recursive: true, force: true }));

  it('ignores the newline that terminates the last line', () => {
    expect(sourceLines('a\nb\n')).toEqual(['a', 'b']);
    expect(sourceLines('a\nb')).toEqual(['a', 'b']);
  });

  it('slices an inclusive 1-based range', () => {
    expect(excerptOf('a\nb\nc\n', 2, 3)).toBe('b\nc');
    expect(excerptOf('a\nb\nc\n', 1, 1)).toBe('a');
  });

  it('accepts a range that ends on the final line of a newline-terminated file', () => {
    const file = join(sandbox, 'two-lines.ts');
    writeFileSync(file, 'const a = 1;\nconst b = 2;\n');
    const issues = checkEvidence(sandbox, {
      evidence: [
        {
          id: 'ev-last',
          path: 'two-lines.ts',
          startLine: 2,
          endLine: 2,
          excerpt: 'const b = 2;',
          sourceKind: 'static',
          revision: 'r',
        },
      ],
    });
    expect(issues).toEqual([]);
  });
});

describe('fixtureRevision', () => {
  const sandbox = mkdtempSync(join(tmpdir(), 'atlas-revision-'));
  afterAll(() => rmSync(sandbox, { recursive: true, force: true }));

  const write = (name: string, text: string) => writeFileSync(join(sandbox, name), text);

  it('is the same for the same content', () => {
    write('a.ts', 'export const a = 1;\n');
    expect(fixtureRevision(sandbox)).toBe(fixtureRevision(sandbox));
  });

  it('names the fixture root it hashes', () => {
    expect(fixtureRevision(DEFAULT_FIXTURE_ROOT)).toMatch(/^demo-target@[0-9a-f]{12}$/);
  });

  it('changes when a file changes', () => {
    write('a.ts', 'export const a = 1;\n');
    const before = fixtureRevision(sandbox);
    write('a.ts', 'export const a = 2;\n');
    expect(fixtureRevision(sandbox)).not.toBe(before);
  });

  it('changes when a file is added or removed', () => {
    write('a.ts', 'export const a = 1;\n');
    const one = fixtureRevision(sandbox);
    write('b.ts', 'export const b = 1;\n');
    const two = fixtureRevision(sandbox);
    expect(two).not.toBe(one);
    rmSync(join(sandbox, 'b.ts'));
    expect(fixtureRevision(sandbox)).toBe(one);
  });

  it('distinguishes the same content under a different path', () => {
    rmSync(join(sandbox, 'a.ts'));
    write('one.ts', 'same\n');
    const one = fixtureRevision(sandbox);
    rmSync(join(sandbox, 'one.ts'));
    write('two.ts', 'same\n');
    expect(fixtureRevision(sandbox)).not.toBe(one);
  });
});

describe('the sample report is stamped with the revision it was anchored against', () => {
  it('records the fixture root content hash, not a placeholder', () => {
    for (const { report } of reports) {
      expect(report.input.repositoryRevision).toBe(fixtureRevision(root));
    }
  });

  it('stamps every evidence entry with the report revision', () => {
    for (const { report } of reports) {
      for (const entry of report.evidence) expect(entry.revision).toBe(report.input.repositoryRevision);
    }
  });
});

describe('checkEvidence rejects a report anchored against another revision', () => {
  it('a stored revision that no longer matches the fixture root', () => {
    const report = mutate((r) => {
      r.input.repositoryRevision = 'demo-target@000000000000';
      for (const entry of r.evidence) entry.revision = 'demo-target@000000000000';
    });
    expect(codes(report)).toEqual(['stale-revision']);
  });

  it('an evidence entry that disagrees with the report', () => {
    const report = mutate((r) => {
      const entry = r.evidence.find((e) => e.id === 'ev-can-submit');
      if (entry) entry.revision = 'demo-target@111111111111';
    });
    const issues = checkEvidence(root, report);
    expect(issues.map((i) => i.code)).toEqual(['revision-mismatch']);
    expect(issues[0]?.evidenceId).toBe('ev-can-submit');
  });

  it('says nothing about the revision when the report carries the right one', () => {
    expect(codes(sample.report)).toEqual([]);
  });
});
