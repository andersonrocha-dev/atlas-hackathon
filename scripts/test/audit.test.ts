/**
 * The audit's own acceptance criteria (WO-E551AA): removing evidence must flip a
 * requirement to `not_met` and its Work Order to `incomplete`, and a `met`
 * verdict must always cite something.
 *
 * Commands are stubbed: this test runs inside `pnpm test`, so it must not shell
 * out to `pnpm test` again. Every file, contains and test probe is evaluated for
 * real against the working tree.
 */
import { describe, expect, it } from 'vitest';
import {
  citationViolations,
  collectTestNames,
  defaultContext,
  evaluateAudit,
  evaluateItem,
  workOrderVerdict,
  type AuditContext,
  type ItemResult,
} from '../check-audit';
import { WORK_ORDERS } from '../audit/work-orders';
import { command, contains, file, note, test as testProbe } from '../audit/types';

/** The real tree, with the workspace commands assumed green. */
function context(overrides: Partial<AuditContext> = {}): AuditContext {
  const base = defaultContext();
  return { ...base, runCommand: () => true, ...overrides };
}

/** The same tree with one path hidden, as if the file had been deleted. */
function withoutFile(path: string): AuditContext {
  const base = context();
  return {
    ...base,
    exists: (candidate) => (candidate === path ? false : base.exists(candidate)),
    read: (candidate) => {
      if (candidate === path) throw new Error(`${path} is gone`);
      return base.read(candidate);
    },
  };
}

const find = (results: ReturnType<typeof evaluateAudit>, id: string) => {
  const wo = results.find((w) => w.id === id);
  if (!wo) throw new Error(`work order ${id} missing`);
  return wo;
};
const item = (items: ItemResult[], id: string) => {
  const found = items.find((i) => i.id === id);
  if (!found) throw new Error(`item ${id} missing`);
  return found;
};

const SUBMISSION_POLICY = 'demo-target/services/identity-access/permissions.ts';

describe('the audit covers the Work Orders it claims to', () => {
  it('has all four scaffold Work Orders with every requirement and criterion', () => {
    expect(WORK_ORDERS.map((w) => w.id)).toEqual(['1e032e0e', 'b261c620', '351d1db4', '6ea9b2e2']);
    const counts = WORK_ORDERS.map((w) => [w.requirements.length, w.acceptanceCriteria.length]);
    expect(counts).toEqual([
      [8, 8],
      [11, 7],
      [12, 9],
      [13, 9],
    ]);
  });

  it('gives every item a unique id within its Work Order', () => {
    for (const wo of WORK_ORDERS) {
      const ids = [...wo.requirements, ...wo.acceptanceCriteria].map((i) => i.id);
      expect(new Set(ids).size, wo.id).toBe(ids.length);
    }
  });

  it('finds the suite it cites tests from', () => {
    const names = collectTestNames(defaultContext().repoRoot);
    expect(names.size).toBeGreaterThan(100);
    expect(names).toContain('accepts the minimal valid report');
  });
});

describe('verdicts on the current tree', () => {
  const results = evaluateAudit(context());

  it('every "met" verdict cites a path, test, command or commit', () => {
    expect(citationViolations(results)).toEqual([]);
  });

  it('reports the workspace and contract Work Order as complete', () => {
    expect(find(results, '1e032e0e').verdict).toBe('complete');
  });

  it('reports the other three as complete on an accepted delivery, and nothing else', () => {
    for (const id of ['b261c620', '351d1db4', '6ea9b2e2']) {
      const wo = find(results, id);
      expect(wo.verdict, id).toBe('complete (accepted)');
      const items = [...wo.requirements, ...wo.acceptanceCriteria];
      expect(items.filter((i) => i.verdict === 'not_met'), id).toEqual([]);
      expect(items.filter((i) => i.verdict === 'not_verifiable'), id).toEqual([]);

      // The waiver is recorded as a waiver: the fact it does not satisfy, and
      // the decision that stands in for it, both named on the item itself.
      const accepted = items.filter((i) => i.verdict === 'accepted');
      expect(accepted.length, id).toBeGreaterThan(0);
      for (const entry of accepted) {
        expect(entry.because, `${id} ${entry.id}`).toContain('78398ff');
        expect(entry.because, `${id} ${entry.id}`).toContain('delivery of record');
      }
    }
  });

  it('never counts an accepted item as met', () => {
    const accepted = results
      .flatMap((wo) => [...wo.requirements, ...wo.acceptanceCriteria])
      .filter((i) => i.verdict === 'accepted');
    expect(accepted.length).toBe(6);
    for (const entry of accepted) expect(entry.verdict).not.toBe('met');
  });
});

// The acceptance criterion this check exists for.
describe('deleting required evidence flips the verdict', () => {
  const results = evaluateAudit(withoutFile(SUBMISSION_POLICY));
  const seeded = find(results, '351d1db4');

  it("turns the seeded code Work Order's verdict into incomplete", () => {
    expect(seeded.verdict).toBe('incomplete');
  });

  it('turns the requirements that depend on the submission policy into not met', () => {
    expect(item(seeded.requirements, 'R1').verdict).toBe('not_met');
    expect(item(seeded.requirements, 'R1').failures.join(' ')).toContain(SUBMISSION_POLICY);
    expect(item(seeded.requirements, 'R2').verdict).toBe('not_met');
    expect(item(seeded.requirements, 'R6').verdict).toBe('not_met');
  });

  it('leaves the unrelated Work Order alone', () => {
    expect(find(results, '1e032e0e').verdict).toBe('complete');
  });

  it('restores the verdict once the file is back', () => {
    // Whatever the Work Order reads with the file in place: the point is that
    // hiding it changed the verdict and restoring it changes it back, not what
    // that verdict happens to be today.
    const restored = find(evaluateAudit(context()), '351d1db4');
    expect(restored.verdict).not.toBe(seeded.verdict);
    expect(restored.verdict).toBe('complete (accepted)');
    expect(item(restored.requirements, 'R1').verdict).toBe('met');
  });
});

describe('an item can only be met by evidence', () => {
  const ctx = context();

  it('a note alone is never met', () => {
    const result = evaluateItem({ id: 'X', text: 'a claim', evidence: [note('trust me')] }, ctx);
    expect(result.verdict).toBe('not_verifiable');
    expect(result.because).toContain('no path, test, command or commit is cited');
    expect(result.citations).toEqual([]);
  });

  it('a real path, test or command is met and carries a citation', () => {
    for (const probe of [file('package.json'), testProbe('accepts the minimal valid report'), command('pnpm test')]) {
      const result = evaluateItem({ id: 'X', text: 'a claim', evidence: [probe] }, ctx);
      expect(result.verdict).toBe('met');
      expect(result.citations).toHaveLength(1);
    }
  });

  it('a missing path, unknown test or failing command is not met', () => {
    expect(evaluateItem({ id: 'X', text: '', evidence: [file('nope.ts')] }, ctx).verdict).toBe('not_met');
    expect(evaluateItem({ id: 'X', text: '', evidence: [testProbe('no such test')] }, ctx).verdict).toBe('not_met');
    expect(
      evaluateItem({ id: 'X', text: '', evidence: [contains('package.json', 'not in here')] }, ctx).verdict,
    ).toBe('not_met');
    const failing = { ...ctx, runCommand: () => false };
    expect(evaluateItem({ id: 'X', text: '', evidence: [command('pnpm test')] }, failing).verdict).toBe('not_met');
  });

  it('one failing probe is enough, however many pass', () => {
    const result = evaluateItem(
      { id: 'X', text: '', evidence: [file('package.json'), file('README.md'), file('gone.ts')] },
      ctx,
    );
    expect(result.verdict).toBe('not_met');
    expect(result.failures).toEqual(['gone.ts is missing']);
  });
});

describe('work order verdicts', () => {
  const of = (verdicts: ItemResult['verdict'][]) =>
    workOrderVerdict(verdicts.map((verdict, i) => ({ id: `I${i}`, text: '', verdict, citations: ['x'], failures: [] })));

  it('is complete only when every item is met', () => {
    expect(of(['met', 'met'])).toBe('complete');
    expect(of(['met', 'not_verifiable'])).toBe('not verifiable');
    expect(of(['met', 'not_met'])).toBe('incomplete');
    expect(of(['not_met', 'not_verifiable'])).toBe('incomplete');
  });

  it('marks an accepted waiver apart from an earned complete', () => {
    expect(of(['met', 'accepted'])).toBe('complete (accepted)');
    expect(of(['accepted', 'accepted'])).toBe('complete (accepted)');
  });

  // A waiver covers the one item it was granted for; it never hides a failure.
  it('lets a real failure outrank an accepted waiver', () => {
    expect(of(['accepted', 'not_met'])).toBe('incomplete');
    expect(of(['accepted', 'not_verifiable'])).toBe('not verifiable');
  });
});
