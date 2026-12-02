/**
 * This file is in `SELF_EXCLUDED`: it plants the very patterns the scan looks
 * for, so scanning it would always match. Every planted value below is fake.
 */
import { describe, expect, it } from 'vitest';
import { checkHygiene, loadTargets, SELF_EXCLUDED, type ScanTarget } from '../check-hygiene';

const targets = loadTargets();
const one = (text: string, file = 'demo-target/sample.ts'): ScanTarget[] => [{ file, text }];
const codes = (text: string, file?: string) => checkHygiene(one(text, file)).map((issue) => issue.code);
const labels = (text: string, file?: string) => checkHygiene(one(text, file)).map((issue) => issue.label);

describe('the repository is clean', () => {
  it('has no credentials, personal or clinical data, and no CVS branding', () => {
    expect(checkHygiene(targets)).toEqual([]);
  });

  it('scans the Atlas app, the seeded code, the fixtures and the scripts, committed or not', () => {
    const files = targets.map((t) => t.file);
    expect(files).toContain('apps/atlas-web/components/workspace.tsx');
    expect(files).toContain('demo-target/services/identity-access/permissions.ts');
    expect(files).toContain('packages/demo-fixtures/data/dataset.json');
    expect(files).toContain('scripts/check-evidence.ts');
    expect(files).toContain('README.md');
    expect(targets.length).toBeGreaterThan(100);
  });

  it('excludes only the files whose content is the patterns themselves', () => {
    expect(SELF_EXCLUDED).toEqual([
      'scripts/check-hygiene.ts',
      'scripts/test/hygiene.test.ts',
      'packages/demo-fixtures/test/hygiene.test.ts',
    ]);
    for (const file of SELF_EXCLUDED) expect(targets.map((t) => t.file)).not.toContain(file);
  });
});

describe('credentials', () => {
  it('catches a private key block', () => {
    expect(codes('-----BEGIN RSA PRIVATE KEY-----')).toEqual(['secret']);
    expect(codes('-----BEGIN OPENSSH PRIVATE KEY-----')).toEqual(['secret']);
  });

  it('catches provider key and token shapes', () => {
    expect(labels('const k = "AKIAIOSFODNN7EXAMPLE";')).toContain('AWS access key id');
    expect(labels(`const t = "ghp_${'0'.repeat(36)}";`)).toContain('GitHub token');
    expect(labels('const t = "xoxb-000000000000-abcdefghij";')).toContain('Slack token');
    expect(labels(`const k = "AIza${'b'.repeat(35)}";`)).toContain('Google API key');
    expect(labels(`const k = "sk-${'c'.repeat(40)}";`)).toContain('OpenAI-style key');
    expect(labels('const j = "eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxMjM0NTY3ODkwIn0.abcdefghijkl";')).toContain(
      'JSON web token',
    );
  });

  it('catches a bearer token and a password inside a connection string', () => {
    expect(labels('Authorization: Bearer abcdefghijklmnop')).toContain('bearer token literal');
    expect(labels('postgres://admin:hunter2@db.internal/atlas')).toContain('password in a connection string');
  });

  it('does not mistake a package specifier for a credential or an address', () => {
    expect(codes('"packageManager": "pnpm@12.6.0"', 'package.json')).toEqual([]);
    expect(codes('"react": "^19.3.1", "@atlas/web": "workspace:*"', 'package.json')).toEqual([]);
    expect(codes('import { x } from "@atlas/analysis-contracts";')).toEqual([]);
  });

  it('flags a tracked environment file but allows the example', () => {
    expect(checkHygiene([{ file: '.env', text: '' }]).map((i) => i.code)).toEqual(['committed-env']);
    expect(checkHygiene([{ file: 'apps/atlas-web/.env.local', text: '' }]).map((i) => i.code)).toEqual([
      'committed-env',
    ]);
    expect(checkHygiene([{ file: '.env.example', text: '' }])).toEqual([]);
  });
});

describe('personal data', () => {
  it('catches a literal address or phone number even in a disclaimer', () => {
    expect(labels('contact nobody@example.com')).toContain('email address');
    expect(labels('no email like nobody@example.com is stored')).toContain('email address');
    expect(labels('call 555-867-5309')).toContain('phone number');
  });

  it('allows naming an identifier type in order to deny it', () => {
    expect(codes('This dataset contains no SSN, NPI or DEA identifiers.')).toEqual([]);
    expect(codes('No date of birth is stored.')).toEqual([]);
  });

  it('still catches an identifier type asserted as present', () => {
    expect(labels('The record carries the SSN field.')).toContain('national identifier');
    expect(labels('Includes date of birth for each record.')).toContain('date of birth');
  });
});

describe('clinical data', () => {
  it('allows a denial and catches a bare mention', () => {
    expect(codes('It handles administrative requests only: no patient data, no prescriptions.')).toEqual([]);
    expect(labels('The portal stores patient records for each visit.')).toContain('patient data');
    expect(labels('Each request carries a prescription id.')).toContain('prescription data');
    expect(labels('Dispenses metformin to the requester.')).toContain('drug name');
  });
});

describe('branding', () => {
  it('allows the fictional ticket prefix and the not-CVS disclaimers', () => {
    expect(codes('Ticket CVS-DEMO-2841 is fictional.')).toEqual([]);
    expect(codes('It does not describe CVS architecture, policy or operations.')).toEqual([]);
    expect(codes('Not a real CVS ticket, policy or system.')).toEqual([]);
  });

  it('catches CVS named as if it were the real company', () => {
    expect(labels('Built for CVS Health pharmacy operations.')).toContain('CVS named outside a disclaimer');
    expect(codes('Deployed to the CVS production environment.')).toEqual(['brand']);
  });
});

describe('issue reporting', () => {
  it('names the file and the line', () => {
    const issues = checkHygiene(one('clean line\n-----BEGIN PRIVATE KEY-----\nclean again'));
    expect(issues).toHaveLength(1);
    expect(issues[0]).toMatchObject({ code: 'secret', file: 'demo-target/sample.ts', line: 2 });
  });
});
