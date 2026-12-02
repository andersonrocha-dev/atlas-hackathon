import { readFileSync } from 'node:fs';
import { changeRequestSchema } from '@atlas/analysis-contracts';
import { describe, expect, it } from 'vitest';
import { CVS_DEMO_2841_SCENARIOS, TICKETS, buildDataset, getTicket } from '../src';
import { DOCS_DIR, PACKAGE_ROOT, REPO_ROOT } from './paths';

const businessRules = readFileSync(`${DOCS_DIR}/business-rules.md`, 'utf8');
const documentedRuleIds = new Set([...businessRules.matchAll(/^## (BR-\d{2})\b/gm)].map((m) => m[1]));
const manifest = JSON.parse(readFileSync(`${REPO_ROOT}demo-target/atlas-manifest.json`, 'utf8')) as {
  rules: { id: string }[];
};
const manifestRuleIds = new Set(manifest.rules.map((r) => r.id));
const dataset = buildDataset();

describe('business rules', () => {
  it('documents exactly BR-01..BR-08, matching the demo-target manifest', () => {
    const expected = ['BR-01', 'BR-02', 'BR-03', 'BR-04', 'BR-05', 'BR-06', 'BR-07', 'BR-08'];
    expect([...documentedRuleIds]).toEqual(expected);
    expect([...manifestRuleIds].sort()).toEqual(expected);
  });
});

describe('change tickets', () => {
  it('has the three demo tickets', () => {
    expect(TICKETS.map((t) => t.changeRequest.id)).toEqual(['CVS-DEMO-2841', 'CVS-DEMO-2902', 'CVS-DEMO-3017']);
  });

  it.each(TICKETS.map((t) => [t.changeRequest.id, t] as const))('%s conforms to the ChangeRequest contract', (_, ticket) => {
    expect(changeRequestSchema.safeParse(ticket.changeRequest).success).toBe(true);
    const acIds = ticket.changeRequest.acceptanceCriteria.map((ac) => ac.id);
    expect(new Set(acIds).size).toBe(acIds.length);
    const number = ticket.changeRequest.id.replace('CVS-DEMO-', '');
    for (const id of acIds) expect(id).toMatch(new RegExp(`^ac-${number}-\\d{2}$`));
  });

  it('CVS-DEMO-2841 has the nine spec ACs, including cross-region-denied and fail-closed', () => {
    const acs = getTicket('CVS-DEMO-2841')!.changeRequest.acceptanceCriteria;
    expect(acs).toHaveLength(9);
    expect(acs.find((ac) => ac.id === 'ac-2841-05')?.text).toMatch(/outside assigned region: denied/);
    expect(acs.find((ac) => ac.id === 'ac-2841-09')?.text).toMatch(/fail closed/);
  });

  it('CVS-DEMO-3017 is marked optional and not in P0', () => {
    const meta = getTicket('CVS-DEMO-3017')!.meta;
    expect(meta.priority).toBe('optional');
    expect(meta.notInP0).toBe(true);
  });

  it.each(TICKETS.map((t) => [t.changeRequest.id, t] as const))('%s references only existing rules and entities', (_, ticket) => {
    for (const id of ticket.meta.ruleIds) {
      expect(documentedRuleIds).toContain(id);
      expect(manifestRuleIds).toContain(id);
    }
    const { regions, pharmacies, users, requests } = ticket.meta.entityIds;
    const allPharmacies = [...dataset.pharmacies, ...dataset.negativeIdentifiers.pharmacies].map((p) => p.id);
    const allRequests = [...dataset.requests, ...dataset.negativeIdentifiers.requests].map((r) => r.id);
    for (const id of regions) expect(dataset.regions.map((r) => r.id)).toContain(id);
    for (const id of pharmacies) expect(allPharmacies).toContain(id);
    for (const id of users) expect(dataset.users.map((u) => u.userId)).toContain(id);
    for (const id of requests) expect(allRequests).toContain(id);
  });

  it.each(TICKETS.map((t) => [t.changeRequest.id, t] as const))('%s markdown mirrors the JSON acceptance criteria', (id, ticket) => {
    const markdown = readFileSync(`${PACKAGE_ROOT}tickets/${id}.md`, 'utf8');
    const listed = [...markdown.matchAll(/^- \*\*(ac-\d{4}-\d{2})\*\* — (.+)$/gm)].map((m) => ({ id: m[1], text: m[2] }));
    expect(listed).toEqual(ticket.changeRequest.acceptanceCriteria);
  });
});

describe('CVS-DEMO-2841 scenario table', () => {
  const { rows } = CVS_DEMO_2841_SCENARIOS;
  const acIds = getTicket('CVS-DEMO-2841')!.changeRequest.acceptanceCriteria.map((ac) => ac.id);

  it('belongs to CVS-DEMO-2841 and has unique row ids', () => {
    expect(CVS_DEMO_2841_SCENARIOS.changeRequestId).toBe('CVS-DEMO-2841');
    expect(new Set(rows.map((r) => r.id)).size).toBe(rows.length);
  });

  it('has rows that change and rows that do not', () => {
    expect(rows.some((r) => r.changes)).toBe(true);
    expect(rows.some((r) => !r.changes)).toBe(true);
  });

  it('covers every acceptance criterion of the ticket', () => {
    expect(new Set(rows.flatMap((r) => r.acceptanceCriteriaIds))).toEqual(new Set(acIds));
  });

  it('marks the cross-region rows as denied both before and after', () => {
    const crossRegionAdmins = rows.filter((r) => r.regionRelation === 'cross-region' && r.actorRole === 'REGIONAL_ADMIN');
    expect(crossRegionAdmins.length).toBeGreaterThanOrEqual(2);
    for (const row of crossRegionAdmins) {
      expect(row.changes).toBe(false);
      expect(row.expectedResult).toMatch(/^Denied/);
    }
  });

  it('references only existing rules, entities and region relations consistent with the dataset', () => {
    const pharmacies = new Map(dataset.pharmacies.map((p) => [p.id, p]));
    const requests = new Map(
      [...dataset.requests, ...dataset.negativeIdentifiers.requests].map((r) => [r.id, r] as const),
    );
    for (const row of rows) {
      for (const id of row.ruleIds) expect(documentedRuleIds).toContain(id);
      for (const id of row.acceptanceCriteriaIds) expect(acIds).toContain(id);
      const actor = dataset.users.find((u) => u.userId === row.actorId);
      expect(actor?.role).toBe(row.actorRole);
      expect(actor?.homePharmacyId).toBe(row.homePharmacyId);
      const request = requests.get(row.requestId);
      expect(request?.targetPharmacyId).toBe(row.targetPharmacyId);
      expect(request?.status).toBe(row.requestState);

      const home = pharmacies.get(row.homePharmacyId);
      const target = pharmacies.get(row.targetPharmacyId);
      const relation = !target
        ? 'unknown-pharmacy'
        : home?.id === target.id
          ? 'home-pharmacy'
          : home?.regionId === target.regionId
            ? 'same-region'
            : 'cross-region';
      expect(row.regionRelation).toBe(relation);
    }
  });

  it('is rendered in CVS-DEMO-2841.md row for row', () => {
    const markdown = readFileSync(`${PACKAGE_ROOT}tickets/CVS-DEMO-2841.md`, 'utf8');
    for (const row of rows) {
      const line = markdown.split('\n').find((l) => l.startsWith(`| ${row.id} |`));
      expect(line, row.id).toBeDefined();
      expect(line).toContain(`| ${row.currentResult} | ${row.expectedResult} |`);
    }
  });
});
