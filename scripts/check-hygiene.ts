/**
 * Repository-wide hygiene scan (spec §10.3, §13): no credentials, no real
 * personal or clinical data, and no CVS branding outside the fictional ticket
 * prefix and the not-CVS disclaimers.
 *
 * `packages/demo-fixtures/test/hygiene.test.ts` already guards the generated
 * fixtures and the demo-target docs. This scan covers every tracked file,
 * including the Atlas app, the seeded code and the scripts.
 *
 *   pnpm check:hygiene
 */
import { execFileSync } from 'node:child_process';
import { readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

export type HygieneIssueCode = 'secret' | 'personal-data' | 'clinical-data' | 'brand' | 'committed-env';

export interface HygieneIssue {
  code: HygieneIssueCode;
  file: string;
  line: number;
  label: string;
}

export interface ScanTarget {
  file: string;
  text: string;
}

/**
 * Files whose own content is the patterns below, so scanning them would always
 * match. Kept deliberately short; everything else is scanned.
 */
export const SELF_EXCLUDED = [
  'scripts/check-hygiene.ts',
  'scripts/test/hygiene.test.ts',
  'packages/demo-fixtures/test/hygiene.test.ts',
];

/** Lock files are machine-generated hashes and URLs: no prose to audit. */
const GENERATED = ['pnpm-lock.yaml'];

const BINARY_OR_NOISE = /\.(png|jpe?g|gif|webp|avif|ico|svg|woff2?|ttf|eot|pdf|zip|gz|mp4|lockb)$/i;

/** High-confidence credential shapes. A generic `token = "..."` is too noisy to be useful. */
const SECRETS: readonly [string, RegExp][] = [
  ['private key block', /-----BEGIN (?:RSA |EC |OPENSSH |PGP )?PRIVATE KEY-----/],
  ['AWS access key id', /\bAKIA[0-9A-Z]{16}\b/],
  ['GitHub token', /\bgh[pousr]_[A-Za-z0-9]{36,}\b/],
  ['Slack token', /\bxox[baprs]-[A-Za-z0-9-]{10,}/],
  ['Google API key', /\bAIza[0-9A-Za-z_-]{35}\b/],
  ['OpenAI-style key', /\bsk-[A-Za-z0-9]{32,}\b/],
  ['JSON web token', /\beyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\b/],
  ['bearer token literal', /authorization\s*[:=]\s*['"`]?\s*bearer\s+\S{12,}/i],
  ['password in a connection string', /\b[a-z][a-z0-9+.-]*:\/\/[^\s/:@]+:[^\s/@]{3,}@/i],
];

const PERSONAL: readonly [string, RegExp][] = [
  ['email address', /[\w.+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}/],
  ['phone number', /\(?\b\d{3}\)?[-. ]\d{3}[-. ]\d{4}\b/],
  ['national identifier', /\bSSN\b|\bNPI\b|\bDEA\b/],
  ['date of birth', /\bDOB\b|date of birth/i],
];

const CLINICAL: readonly [string, RegExp][] = [
  ['patient data', /\bpatients?\b/i],
  ['prescription data', /\bprescriptions?\b|\bRx\b/],
  [
    'drug name',
    /\b(?:atorvastatin|lisinopril|metformin|amoxicillin|oxycodone|hydrocodone|ibuprofen|acetaminophen|insulin|adderall)\b/i,
  ],
];

/**
 * A disclaimer that denies the sensitive thing is the point, not a leak:
 * "no patient data", "contains no prescriptions". Literal addresses and phone
 * numbers are never excused this way — the string itself is the problem.
 */
function isDenial(line: string): boolean {
  return /\b(?:no|not|never|without|free of|excludes?|exclude|omits?)\b/i.test(line);
}

/** A line may name CVS only as the fictional ticket prefix or inside a not-CVS disclaimer. */
function brandIssue(line: string): boolean {
  const withoutPrefix = line.replace(/CVS-DEMO-/g, '');
  if (!/\bCVS\b/.test(withoutPrefix)) return false;
  return !/\b(?:not|no)\b[^.]*\bCVS\b|\bCVS\b[^.]*\bnot\b/i.test(withoutPrefix);
}

/** Scans the given files. Returns an empty list when everything is clean. */
export function checkHygiene(targets: readonly ScanTarget[]): HygieneIssue[] {
  const issues: HygieneIssue[] = [];

  for (const { file, text } of targets) {
    if (/(?:^|\/)\.env(?:\.|$)/.test(file) && !file.endsWith('.env.example')) {
      issues.push({ code: 'committed-env', file, line: 0, label: 'an environment file is tracked' });
    }

    const lines = text.split('\n');
    for (const [index, line] of lines.entries()) {
      const at = index + 1;
      for (const [label, pattern] of SECRETS) {
        if (pattern.test(line)) issues.push({ code: 'secret', file, line: at, label });
      }
      for (const [label, pattern] of PERSONAL) {
        // An identifier *name* can be disclaimed; a literal address or number cannot.
        const deniable = label === 'national identifier' || label === 'date of birth';
        if (pattern.test(line) && !(deniable && isDenial(line))) {
          issues.push({ code: 'personal-data', file, line: at, label });
        }
      }
      for (const [label, pattern] of CLINICAL) {
        if (pattern.test(line) && !isDenial(line)) issues.push({ code: 'clinical-data', file, line: at, label });
      }
      if (brandIssue(line)) issues.push({ code: 'brand', file, line: at, label: 'CVS named outside a disclaimer' });
    }
  }

  return issues;
}

export const DEFAULT_REPO_ROOT = fileURLToPath(new URL('../', import.meta.url));

/**
 * Every file worth auditing, read from disk: tracked files plus files that are
 * present but not yet committed. New work must not escape the scan just because
 * nobody has run `git add` yet; ignored paths (node_modules, .next, .env) stay out.
 */
export function loadTargets(repoRoot: string = DEFAULT_REPO_ROOT): ScanTarget[] {
  const listed = execFileSync('git', ['ls-files', '-z', '--cached', '--others', '--exclude-standard'], {
    cwd: repoRoot,
    encoding: 'utf8',
  })
    .split('\0')
    .filter(Boolean);
  const skip = new Set([...SELF_EXCLUDED, ...GENERATED]);

  const targets: ScanTarget[] = [];
  for (const file of listed.sort()) {
    if (skip.has(file) || BINARY_OR_NOISE.test(file)) continue;
    const abs = join(repoRoot, file);
    try {
      if (!statSync(abs).isFile()) continue;
    } catch {
      continue; // listed but deleted in the working tree
    }
    targets.push({ file, text: readFileSync(abs, 'utf8') });
  }
  return targets;
}

function main(): void {
  const targets = loadTargets();
  const issues = checkHygiene(targets);
  if (issues.length === 0) {
    console.log(`hygiene: ${targets.length} files clean (no credentials, personal/clinical data or CVS branding)`);
    return;
  }
  for (const issue of issues) console.error(`[${issue.code}] ${issue.file}:${issue.line} ${issue.label}`);
  console.error(`hygiene: ${issues.length} issue(s)`);
  process.exitCode = 1;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
