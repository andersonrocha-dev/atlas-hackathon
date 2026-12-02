import { describe, expect, it } from 'vitest';
import { checkIds, declaredRules, loadArtifacts, type Artifacts } from '../check-ids';

const real = loadArtifacts();

function mutate(edit: (artifacts: Artifacts) => void): Artifacts {
  const copy = structuredClone(real);
  edit(copy);
  return copy;
}

const codes = (artifacts: Artifacts) => checkIds(artifacts).map((issue) => issue.code);

function ticket(artifacts: Artifacts, id: string) {
  const found = artifacts.tickets.find((t) => t.changeRequest.id === id);
  if (!found) throw new Error(`fixture ticket ${id} missing`);
  return found;
}

describe('cross-artifact ids', () => {
  it('resolves every reference in the repository', () => {
    expect(checkIds(real)).toEqual([]);
  });

  it('loaded the fixture universe it claims to check', () => {
    expect(real.rules).toEqual(['BR-01', 'BR-02', 'BR-03', 'BR-04', 'BR-05', 'BR-06', 'BR-07', 'BR-08']);
    expect(real.tickets.map((t) => t.changeRequest.id)).toEqual(['CVS-DEMO-2841', 'CVS-DEMO-2902', 'CVS-DEMO-3017']);
    expect(real.reports.length).toBeGreaterThan(0);
    expect(real.ruleAnnotations.length).toBeGreaterThan(0);
  });

  it('reads rule ids from the business-rules headings', () => {
    expect(declaredRules('# doc\n\n## BR-01\n\ntext\n\n## BR-02\n')).toEqual(['BR-01', 'BR-02']);
    expect(declaredRules('no headings here')).toEqual([]);
  });
});

describe('checkIds rejects dangling references', () => {
  // The acceptance criterion for this check.
  it('a ticket that references a non-existent BR id', () => {
    const artifacts = mutate((a) => ticket(a, 'CVS-DEMO-2841').meta!.ruleIds!.push('BR-99'));
    const issues = checkIds(artifacts);
    expect(issues.map((i) => i.code)).toEqual(['unknown-rule']);
    expect(issues[0]?.message).toContain('BR-99');
  });

  it('a report whose embedded acceptance criteria diverge from the ticket', () => {
    const artifacts = mutate((a) => {
      const request = a.reports[0]!.report.input.request;
      request.acceptanceCriteria = request.acceptanceCriteria.map((ac, i) => ({ ...ac, id: `ac-renamed-${i}` }));
    });
    expect(codes(artifacts)).toEqual(['acceptance-criteria-mismatch']);
  });

  // The defect this check was written for: the report carried its own id scheme
  // for the same nine criteria, so nothing tied it back to the ticket.
  it('a report using a whole parallel id scheme for the same criteria', () => {
    const artifacts = mutate((a) => {
      const { report } = a.reports[0]!;
      const rename = (id: string) => id.replace(/^ac-2841-/, 'ac-parallel-');
      report.input.request.acceptanceCriteria = report.input.request.acceptanceCriteria.map((ac) => ({
        ...ac,
        id: rename(ac.id),
      }));
      for (const item of [...report.tests, ...report.behavior]) {
        item.acceptanceCriteriaIds = item.acceptanceCriteriaIds?.map(rename);
      }
    });
    const issues = checkIds(artifacts);
    expect(issues.map((i) => i.code)).toContain('acceptance-criteria-mismatch');
    expect(issues.filter((i) => i.code === 'unknown-acceptance-criterion').length).toBeGreaterThan(0);
  });

  it('a report whose embedded criteria texts were edited', () => {
    const artifacts = mutate((a) => {
      a.reports[0]!.report.input.request.acceptanceCriteria[0]!.text = 'reworded';
    });
    expect(codes(artifacts)).toEqual(['acceptance-criteria-mismatch']);
  });

  it('a report revision that does not match the ticket', () => {
    const artifacts = mutate((a) => (a.reports[0]!.report.input.request.revision = 7));
    expect(codes(artifacts)).toEqual(['request-revision-mismatch']);
  });

  it('a report test citing an acceptance criterion the ticket does not have', () => {
    const artifacts = mutate((a) => a.reports[0]!.report.tests[0]!.acceptanceCriteriaIds!.push('ac-2841-99'));
    expect(codes(artifacts)).toEqual(['unknown-acceptance-criterion']);
  });

  it('a report that belongs to no ticket', () => {
    const artifacts = mutate((a) => (a.reports[0]!.report.input.request.id = 'CVS-DEMO-0000'));
    expect(codes(artifacts)).toEqual(['unknown-ticket']);
  });

  it('a rule node whose label names an undeclared rule', () => {
    const artifacts = mutate((a) => {
      const node = a.reports[0]!.report.nodes.find((n) => n.kind === 'rule');
      node!.label = 'BR-42 invented rule';
    });
    expect(codes(artifacts)).toEqual(['unknown-rule']);
  });

  it('a rule node that does not name any rule', () => {
    const artifacts = mutate((a) => {
      const node = a.reports[0]!.report.nodes.find((n) => n.kind === 'rule');
      node!.label = 'unlabelled';
    });
    expect(codes(artifacts)).toEqual(['invalid-fixture']);
  });

  it('a @rule annotation in the seeded code naming an undeclared rule', () => {
    const artifacts = mutate((a) => a.ruleAnnotations.push({ file: 'services/x.ts', rule: 'BR-77' }));
    expect(codes(artifacts)).toEqual(['unknown-rule']);
  });

  it('a scenario row pointing at an entity outside the dataset', () => {
    expect(codes(mutate((a) => (a.scenarios[0]!.rows[0]!.targetPharmacyId = 'PH-000')))).toEqual(['unknown-entity']);
    expect(codes(mutate((a) => (a.scenarios[0]!.rows[0]!.actorId = 'U-NOBODY')))).toEqual(['unknown-entity']);
    expect(codes(mutate((a) => (a.scenarios[0]!.rows[0]!.requestId = 'REQ-0000')))).toEqual(['unknown-entity']);
  });

  it('a scenario table that belongs to no ticket', () => {
    expect(codes(mutate((a) => (a.scenarios[0]!.changeRequestId = 'CVS-DEMO-0000')))).toEqual(['unknown-ticket']);
  });

  it('a scenario row citing an acceptance criterion of another ticket', () => {
    const artifacts = mutate((a) => (a.scenarios[0]!.rows[0]!.acceptanceCriteriaIds = ['ac-2902-01']));
    expect(codes(artifacts)).toEqual(['unknown-acceptance-criterion']);
  });

  it('a ticket entity id outside the dataset', () => {
    const artifacts = mutate((a) => ticket(a, 'CVS-DEMO-2841').meta!.entityIds!.users!.push('U-GHOST'));
    expect(codes(artifacts)).toEqual(['unknown-entity']);
  });

  it('duplicated acceptance criterion ids inside one ticket', () => {
    const artifacts = mutate((a) => {
      const acs = ticket(a, 'CVS-DEMO-2841').changeRequest.acceptanceCriteria;
      acs.push({ ...acs[0]! });
    });
    expect(codes(artifacts)).toEqual(expect.arrayContaining(['invalid-fixture', 'acceptance-criteria-mismatch']));
  });

  it('an empty rule or ticket universe', () => {
    expect(codes(mutate((a) => (a.rules = [])))).toContain('invalid-fixture');
    expect(codes(mutate((a) => (a.tickets = [])))).toContain('invalid-fixture');
  });
});

/**
 * A contract fixture illustrates the report schema and nothing checks it
 * against the dataset. Borrowing a real ticket's id is how it starts reading
 * as a second, divergent version of that ticket.
 */
describe('contract fixtures keep out of the dataset namespace', () => {
  it('loads them and finds none claiming a ticket', () => {
    expect(real.contractFixtures.length).toBeGreaterThan(0);
    const claimed = real.contractFixtures.map((f) => f.requestId);
    for (const t of real.tickets) expect(claimed).not.toContain(t.changeRequest.id);
  });

  it('rejects a contract fixture that claims a ticket id', () => {
    const artifacts = mutate((a) => {
      a.contractFixtures[0]!.requestId = 'CVS-DEMO-2841';
    });
    expect(codes(artifacts)).toContain('contract-fixture-claims-ticket');
    expect(checkIds(artifacts).find((i) => i.code === 'contract-fixture-claims-ticket')?.message).toContain(
      'CVS-DEMO-2841',
    );
  });

  it('allows a fixture id of its own', () => {
    const artifacts = mutate((a) => {
      a.contractFixtures[0]!.requestId = 'CONTRACT-EXAMPLE-9';
    });
    expect(codes(artifacts)).not.toContain('contract-fixture-claims-ticket');
  });
});
