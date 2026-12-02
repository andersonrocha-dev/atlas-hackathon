import { mkdtempSync, rmSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import {
  checkManifest,
  DEFAULT_FIXTURE_ROOT,
  loadManifest,
  type ArchitectureManifest,
  type ManifestEntry,
} from '../check-demo-manifest';

const root = DEFAULT_FIXTURE_ROOT;
const real = loadManifest(root) as ArchitectureManifest;

function mutate(edit: (manifest: ArchitectureManifest) => void): ArchitectureManifest {
  const copy = structuredClone(real);
  edit(copy);
  return copy;
}

function entry(manifest: ArchitectureManifest, id: string): ManifestEntry {
  const found = manifest.entries.find((e) => e.id === id);
  if (!found) throw new Error(`fixture entry ${id} missing`);
  return found;
}

const codes = (manifest: ArchitectureManifest) => checkManifest(root, manifest).map((issue) => issue.code);

describe('demo-target architecture manifest', () => {
  it('resolves every entry with no issues', () => {
    expect(checkManifest(root, real)).toEqual([]);
  });

  it('declares event producer/consumers, HTTP links, rule enforcement and test coverage', () => {
    const relations = new Set(real.entries.map((e) => e.relation));
    expect([...relations].sort()).toEqual(['consumes', 'covers', 'enforces', 'implements', 'publishes', 'uses_api']);
    expect(real.entries.every((e) => e.provenance === 'declared')).toBe(true);
    expect(real.rules.map((r) => r.id)).toEqual(['BR-01', 'BR-02', 'BR-03', 'BR-04', 'BR-05', 'BR-06', 'BR-07', 'BR-08']);
  });
});

describe('checkManifest reports unresolved entries', () => {
  it('missing file', () => {
    const m = mutate((x) => (entry(x, 'm-pub-request-submitted').from = { file: 'services/request-service/gone.ts', symbol: 'submitRequest' }));
    expect(codes(m)).toContain('missing-file');
  });

  it('missing symbol', () => {
    const m = mutate((x) => (entry(x, 'm-con-notification').from = { file: 'services/notification-service/routeNotification.ts', symbol: 'noSuchHandler' }));
    expect(codes(m)).toContain('missing-symbol');
  });

  it('unknown relation', () => {
    const m = mutate((x) => (entry(x, 'm-api-client-submit').relation = 'talks_to'));
    expect(codes(m)).toContain('unknown-relation');
  });

  it('unknown rule', () => {
    const m = mutate((x) => (entry(x, 'm-enf-aggregateRequests-BR-07').to = { rule: 'BR-99' }));
    expect(codes(m)).toEqual(expect.arrayContaining(['unknown-rule', 'rule-not-annotated', 'undeclared-rule-annotation']));
  });

  it('rule declared on a symbol that does not carry the annotation', () => {
    const m = mutate((x) => (entry(x, 'm-enf-aggregateRequests-BR-07').to = { rule: 'BR-01' }));
    expect(codes(m)).toContain('rule-not-annotated');
  });

  it('path traversal or absolute paths', () => {
    expect(codes(mutate((x) => (entry(x, 'm-con-reporting').from = { file: '../package.json' })))).toContain('path-outside-root');
    expect(codes(mutate((x) => (entry(x, 'm-con-reporting').from = { file: '/etc/hosts' })))).toContain('path-outside-root');
  });

  it('duplicate ids', () => {
    const m = mutate((x) => x.entries.push({ ...entry(x, 'm-con-reporting') }));
    expect(codes(m)).toContain('duplicate-id');
  });

  it('non-declared provenance and malformed entries', () => {
    expect(codes(mutate((x) => (entry(x, 'm-con-reporting').provenance = 'static')))).toContain('invalid-entry');
    expect(codes(mutate((x) => x.entries.push({ id: 'm-bad' } as ManifestEntry)))).toContain('invalid-entry');
    expect(checkManifest(root, { entries: 'nope' }).map((i) => i.code)).toEqual(['invalid-manifest']);
  });

  it('a test file without coverage entries', () => {
    const m = mutate((x) => (x.entries = x.entries.filter((e) => !('file' in e.from && e.from.file === 'tests/portal/RequestList.test.tsx'))));
    expect(codes(m)).toContain('uncovered-test-file');
  });

  it('an annotated symbol without an enforces entry', () => {
    const m = mutate((x) => (x.entries = x.entries.filter((e) => e.id !== 'm-enf-resolveActor-BR-08')));
    expect(codes(m)).toEqual(['undeclared-rule-annotation']);
  });
});

describe('checkManifest path safety', () => {
  const sandbox = mkdtempSync(join(tmpdir(), 'atlas-manifest-'));
  afterAll(() => rmSync(sandbox, { recursive: true, force: true }));

  it('rejects a symlink that escapes the fixture root', () => {
    symlinkSync(join(root, 'package.json'), join(sandbox, 'escape.ts'));
    const issues = checkManifest(sandbox, {
      version: 1,
      rules: [],
      entries: [{ id: 'm-x', relation: 'uses_api', provenance: 'declared', from: { file: 'escape.ts' }, to: { file: 'escape.ts' } }],
    });
    expect(issues.map((i) => i.code)).toContain('path-outside-root');
  });
});
