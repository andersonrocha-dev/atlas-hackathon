import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { buildDataset, serializeDataset } from '../src';
import { PACKAGE_ROOT } from './paths';

describe('synthetic dataset — determinism', () => {
  it('builds identical content on every call', () => {
    expect(serializeDataset(buildDataset())).toBe(serializeDataset(buildDataset()));
  });

  it('matches the committed data/dataset.json snapshot', () => {
    const committed = readFileSync(`${PACKAGE_ROOT}data/dataset.json`, 'utf8');
    expect(committed).toBe(serializeDataset(buildDataset()));
  });

  it('changes when the seed changes (the PRNG is really used)', () => {
    expect(serializeDataset(buildDataset(1))).not.toBe(serializeDataset(buildDataset()));
  });

  it('is deeply frozen', () => {
    const dataset = buildDataset();
    expect(Object.isFrozen(dataset)).toBe(true);
    expect(Object.isFrozen(dataset.users[0])).toBe(true);
  });
});

describe('synthetic dataset — coverage', () => {
  const dataset = buildDataset();

  it('covers both regions and all four pharmacies', () => {
    expect(dataset.regions.map((r) => r.id)).toEqual(['NORTH-DEMO', 'SOUTH-DEMO']);
    expect(dataset.pharmacies.map((p) => p.id)).toEqual(['PH-101', 'PH-102', 'PH-201', 'PH-202']);
  });

  it('covers every role and an unrelated-region user for each region', () => {
    const personas = new Set(dataset.users.flatMap((u) => u.personas));
    expect(personas).toEqual(
      new Set([
        'standard-employee',
        'regional-admin',
        'unrelated-region-user:NORTH-DEMO',
        'unrelated-region-user:SOUTH-DEMO',
      ]),
    );
    for (const user of dataset.users) {
      for (const persona of user.personas) {
        if (persona.startsWith('unrelated-region-user:')) {
          expect(user.assignedRegionId).toBeDefined();
          expect(persona).not.toBe(`unrelated-region-user:${user.assignedRegionId}`);
        }
      }
    }
  });

  it('has current requests in DRAFT, SUBMITTED and APPROVED', () => {
    const seed = dataset.requests.filter((r) => r.origin === 'seed');
    expect(new Set(seed.map((r) => r.status))).toEqual(new Set(['DRAFT', 'SUBMITTED', 'APPROVED']));
  });

  it('has history: audit events, notifications and reporting aggregates', () => {
    expect(dataset.requests.filter((r) => r.origin === 'historical').length).toBeGreaterThan(0);
    expect(dataset.auditEvents.length).toBeGreaterThan(0);
    expect(dataset.notifications.length).toBe(dataset.auditEvents.length);
    expect(dataset.reportingAggregates.length).toBeGreaterThan(0);
  });

  it('keeps derived history internally consistent', () => {
    const submitted = dataset.requests.filter((r) => r.submittedAt !== undefined);
    expect(dataset.auditEvents.map((a) => a.requestId).sort()).toEqual(submitted.map((r) => r.id).sort());
    const total = dataset.reportingAggregates.reduce((sum, row) => sum + row.submittedCount, 0);
    expect(total).toBe(submitted.length);
    for (const request of submitted) {
      const notification = dataset.notifications.find((n) => n.requestId === request.id);
      expect(notification?.recipientInbox).toBe(`inbox:${request.targetPharmacyId}:operations`);
    }
    // History follows the baseline: every submitter's home pharmacy is the target.
    for (const request of submitted) {
      const submitter = dataset.users.find((u) => u.userId === request.submittedBy);
      expect(submitter?.homePharmacyId).toBe(request.targetPharmacyId);
    }
  });

  it('has unique ids', () => {
    const ids = [
      ...dataset.requests.map((r) => r.id),
      ...dataset.negativeIdentifiers.requests.map((r) => r.id),
    ];
    expect(new Set(ids).size).toBe(ids.length);
    const auditIds = dataset.auditEvents.map((a) => a.auditId);
    expect(new Set(auditIds).size).toBe(auditIds.length);
  });

  it('references only entities that exist in the dataset', () => {
    const pharmacyIds = new Set([
      ...dataset.pharmacies.map((p) => p.id),
      ...dataset.negativeIdentifiers.pharmacies.map((p) => p.id),
    ]);
    const userIds = new Set(dataset.users.map((u) => u.userId));
    const regionIds = new Set(dataset.regions.map((r) => r.id));
    for (const p of dataset.pharmacies) expect(regionIds).toContain(p.regionId);
    for (const u of dataset.users) {
      expect(pharmacyIds).toContain(u.homePharmacyId);
      if (u.assignedRegionId) expect(regionIds).toContain(u.assignedRegionId);
    }
    for (const r of [...dataset.requests, ...dataset.negativeIdentifiers.requests]) {
      expect(pharmacyIds).toContain(r.targetPharmacyId);
    }
    for (const r of dataset.requests) {
      expect(userIds).toContain(r.createdBy);
      if (r.submittedBy) expect(userIds).toContain(r.submittedBy);
    }
    for (const a of dataset.auditEvents) {
      expect(userIds).toContain(a.actorId);
      expect(pharmacyIds).toContain(a.targetPharmacyId);
    }
    for (const row of dataset.reportingAggregates) {
      expect(regionIds).toContain(row.regionId);
      expect(pharmacyIds).toContain(row.pharmacyId);
    }
  });
});
