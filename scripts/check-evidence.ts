/**
 * Checks that every `Evidence` entry of an investigation report points at a real
 * file inside the fixture root and that its excerpt is exactly the content of the
 * referenced lines (spec §8.1, §10.1 "evidence ranges match repository content").
 *
 * Read-only by default: it never writes inside the fixture root.
 *
 * It also sweeps the repository: every report-shaped JSON file must live either
 * in the reports directory, where its evidence is checked in full, or in the
 * contract package's fixtures, where it illustrates the schema and must resolve
 * to nothing real. A report anywhere else is an error, because a report nobody
 * checks is how a wrong excerpt survives.
 *
 *   pnpm check:evidence [--write] [reportPath...]
 *
 * `--write` re-stamps a stale revision and refills the `excerpt` of entries whose
 * path and line range already resolve, copying the real file content verbatim. It
 * never invents content and never guesses a path or a range: a wrong path or an
 * out-of-range anchor stays an issue for a human to re-anchor.
 *
 * Re-stamping rewrites only the revision strings, leaving the file's formatting
 * alone. Refilling an excerpt rewrites the whole file as formatted JSON, which
 * normalises any hand-formatting it had.
 */
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, realpathSync, statSync, writeFileSync } from 'node:fs';
import { basename, isAbsolute, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

export interface EvidenceEntry {
  id: string;
  path: string;
  startLine: number;
  endLine: number;
  excerpt: string;
  sourceKind: string;
  revision: string;
}

export type EvidenceIssueCode =
  | 'invalid-report'
  | 'invalid-entry'
  | 'duplicate-id'
  | 'path-outside-root'
  | 'missing-file'
  | 'invalid-range'
  | 'excerpt-mismatch'
  | 'stale-revision'
  | 'revision-mismatch'
  | 'contract-fixture-resolves'
  | 'unscoped-report';

export interface EvidenceIssue {
  code: EvidenceIssueCode;
  evidenceId?: string;
  message: string;
}

/** Splits file text into lines, ignoring the newline that terminates the last line. */
export function sourceLines(text: string): string[] {
  return text.replace(/\n$/, '').split('\n');
}

/** The exact text of lines `startLine..endLine` (1-based, inclusive). */
export function excerptOf(text: string, startLine: number, endLine: number): string {
  return sourceLines(text).slice(startLine - 1, endLine).join('\n');
}

const IGNORED_DIRS = new Set(['node_modules', '.next', 'dist', 'coverage']);

/** Every file under the fixture root, relative and sorted, so the hash is stable. */
export function listFixtureFiles(root: string, dir = root, out: string[] = []): string[] {
  for (const name of readdirSync(dir).sort()) {
    if (IGNORED_DIRS.has(name)) continue;
    const abs = join(dir, name);
    if (statSync(abs).isDirectory()) listFixtureFiles(root, abs, out);
    else out.push(relative(root, abs).split(sep).join('/'));
  }
  return out.sort();
}

/**
 * A content hash of the fixture root (spec §7.1), as `<root name>@<12 hex>`.
 *
 * Both the path and the bytes of every file go into the digest, so moving a file
 * changes the revision even when its content does not. A report stamped with a
 * revision that no longer matches was anchored against different code, and its
 * excerpts cannot be trusted even if they happen to still line up.
 */
export function fixtureRevision(fixtureRoot: string): string {
  const root = realpathSync(fixtureRoot);
  const hash = createHash('sha256');
  for (const file of listFixtureFiles(root)) {
    hash.update(file);
    hash.update('\0');
    hash.update(readFileSync(join(root, file)));
    hash.update('\0');
  }
  return `${basename(root)}@${hash.digest('hex').slice(0, 12)}`;
}

function isEvidenceEntry(value: unknown): value is EvidenceEntry {
  if (!value || typeof value !== 'object') return false;
  const e = value as Record<string, unknown>;
  return (
    typeof e.id === 'string' &&
    typeof e.path === 'string' &&
    typeof e.startLine === 'number' &&
    typeof e.endLine === 'number' &&
    typeof e.excerpt === 'string'
  );
}

/**
 * Validates every evidence entry of `report` against `fixtureRoot`.
 * Returns an empty list when every entry resolves and matches.
 */
export function checkEvidence(fixtureRoot: string, report: unknown): EvidenceIssue[] {
  const issues: EvidenceIssue[] = [];
  const root = realpathSync(fixtureRoot);

  const evidence = (report as { evidence?: unknown } | null)?.evidence;
  if (!Array.isArray(evidence)) {
    return [{ code: 'invalid-report', message: 'report must have an "evidence" array' }];
  }

  // Only a full report carries a revision; a bare evidence list (as the tests
  // and the --write path pass) has nothing to compare against.
  const stored = (report as { input?: { repositoryRevision?: unknown } } | null)?.input?.repositoryRevision;
  const reportRevision = typeof stored === 'string' && stored.length > 0 ? stored : undefined;
  if (reportRevision !== undefined) {
    const expected = fixtureRevision(root);
    if (reportRevision !== expected) {
      issues.push({
        code: 'stale-revision',
        message: `report revision "${reportRevision}" does not match the fixture root ("${expected}")`,
      });
    }
  }

  const seenIds = new Set<string>();
  const textCache = new Map<string, string>();

  for (const raw of evidence) {
    if (!isEvidenceEntry(raw)) {
      issues.push({ code: 'invalid-entry', message: 'evidence needs id, path, startLine, endLine and excerpt' });
      continue;
    }
    const entry = raw;
    const evidenceId = entry.id;

    if (seenIds.has(evidenceId)) {
      issues.push({ code: 'duplicate-id', evidenceId, message: `id "${evidenceId}" is used twice` });
    }
    seenIds.add(evidenceId);

    if (reportRevision !== undefined && entry.revision !== reportRevision) {
      issues.push({
        code: 'revision-mismatch',
        evidenceId,
        message: `revision "${entry.revision}" differs from the report's "${reportRevision}"`,
      });
    }

    if (isAbsolute(entry.path) || entry.path.includes('\\') || entry.path.split('/').includes('..')) {
      issues.push({
        code: 'path-outside-root',
        evidenceId,
        message: `"${entry.path}" must be a relative path inside the fixture root`,
      });
      continue;
    }

    const abs = resolve(root, entry.path);
    if (!existsSync(abs) || !statSync(abs).isFile()) {
      issues.push({ code: 'missing-file', evidenceId, message: `"${entry.path}" does not exist` });
      continue;
    }

    const real = realpathSync(abs);
    if (real !== root && !real.startsWith(root + sep)) {
      issues.push({ code: 'path-outside-root', evidenceId, message: `"${entry.path}" resolves outside the fixture root` });
      continue;
    }

    let text = textCache.get(real);
    if (text === undefined) {
      text = readFileSync(real, 'utf8');
      textCache.set(real, text);
    }
    const lineCount = sourceLines(text).length;

    if (!Number.isInteger(entry.startLine) || !Number.isInteger(entry.endLine) || entry.startLine < 1) {
      issues.push({ code: 'invalid-range', evidenceId, message: `lines must be positive integers, got ${entry.startLine}-${entry.endLine}` });
      continue;
    }
    if (entry.endLine < entry.startLine) {
      issues.push({ code: 'invalid-range', evidenceId, message: `endLine ${entry.endLine} is before startLine ${entry.startLine}` });
      continue;
    }
    if (entry.endLine > lineCount) {
      issues.push({
        code: 'invalid-range',
        evidenceId,
        message: `"${entry.path}" has ${lineCount} lines, range asks for ${entry.startLine}-${entry.endLine}`,
      });
      continue;
    }

    const actual = excerptOf(text, entry.startLine, entry.endLine);
    if (actual !== entry.excerpt) {
      issues.push({
        code: 'excerpt-mismatch',
        evidenceId,
        message: `excerpt does not match ${entry.path}:${entry.startLine}-${entry.endLine}`,
      });
    }
  }

  return issues;
}

/**
 * Returns a copy of `report` whose excerpts are refilled from the fixture root,
 * plus the ids that changed. Entries whose path or range does not resolve are
 * left untouched, so they keep failing `checkEvidence`.
 */
export function refillExcerpts<T extends { evidence: EvidenceEntry[] }>(
  fixtureRoot: string,
  report: T,
): { report: T; refilled: string[] } {
  const root = realpathSync(fixtureRoot);
  const copy = structuredClone(report);
  const refilled: string[] = [];

  for (const entry of copy.evidence) {
    const abs = resolve(root, entry.path);
    if (isAbsolute(entry.path) || entry.path.split('/').includes('..')) continue;
    if (!existsSync(abs) || !statSync(abs).isFile()) continue;
    const text = readFileSync(abs, 'utf8');
    if (entry.endLine > sourceLines(text).length || entry.startLine < 1 || entry.endLine < entry.startLine) continue;
    const actual = excerptOf(text, entry.startLine, entry.endLine);
    if (actual !== entry.excerpt) {
      entry.excerpt = actual;
      refilled.push(entry.id);
    }
  }

  return { report: copy, refilled };
}

/**
 * Replaces the stored revision wherever it appears, in the raw text, so the
 * file keeps the formatting it was written with. Returns the new text, or
 * undefined when the report is already stamped correctly.
 */
export function restampRevision(raw: string, expected: string): string | undefined {
  const parsed = JSON.parse(raw) as { input?: { repositoryRevision?: unknown } };
  const stored = parsed.input?.repositoryRevision;
  if (typeof stored !== 'string' || stored === expected) return undefined;
  const next = raw.split(JSON.stringify(stored)).join(JSON.stringify(expected));
  JSON.parse(next); // must stay valid
  return next;
}

/**
 * Where a report may live, and what that means for its evidence.
 *
 * `evidence` — `packages/demo-fixtures/reports/`: every entry must resolve
 * against the fixture root and match it line for line. Checked in full.
 *
 * `contract` — `packages/analysis-contracts/fixtures/`: illustrates the report
 * schema for the contract's own tests, which must run without the demo target.
 * Its evidence is made up, so it must not resolve against the fixture root —
 * otherwise it reads as evidence while nothing verifies it.
 *
 * `unscoped` — anywhere else, which is an error: a report nobody checks is how
 * a wrong excerpt survives.
 */
export type ReportScope = 'evidence' | 'contract' | 'unscoped';

const EVIDENCE_REPORTS = 'packages/demo-fixtures/reports/';
const CONTRACT_FIXTURES = 'packages/analysis-contracts/fixtures/';

export function reportScope(repoRelativePath: string): ReportScope {
  const path = repoRelativePath.split(sep).join('/');
  if (path.startsWith(EVIDENCE_REPORTS)) return 'evidence';
  if (path.startsWith(CONTRACT_FIXTURES)) return 'contract';
  return 'unscoped';
}

/** An investigation report, recognised by its shape rather than by its name. */
export function isReportShaped(value: unknown): boolean {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const report = value as { runId?: unknown; evidence?: unknown };
  return typeof report.runId === 'string' && Array.isArray(report.evidence);
}

/**
 * A contract fixture must not point at anything real. A path that resolves is
 * a claim about the repository that no check backs up, and the excerpt beside
 * it is free to be wrong forever.
 */
export function checkContractFixture(fixtureRoot: string, report: unknown): EvidenceIssue[] {
  if (!isReportShaped(report) && !Array.isArray((report as { evidence?: unknown })?.evidence)) {
    return [{ code: 'invalid-report', message: 'not a report: no evidence array' }];
  }
  const entries = (report as { evidence: { id?: unknown; path?: unknown }[] }).evidence;
  const issues: EvidenceIssue[] = [];
  for (const entry of entries) {
    if (typeof entry?.path !== 'string') continue;
    if (isAbsolute(entry.path) || entry.path.split('/').includes('..')) continue;
    const abs = resolve(fixtureRoot, entry.path);
    if (existsSync(abs) && statSync(abs).isFile()) {
      issues.push({
        code: 'contract-fixture-resolves',
        ...(typeof entry.id === 'string' ? { evidenceId: entry.id } : {}),
        message:
          `${entry.path} exists in the fixture root, so this illustrative entry reads as evidence; ` +
          'point a contract fixture at a path that cannot resolve',
      });
    }
  }
  return issues;
}

export const DEFAULT_FIXTURE_ROOT = fileURLToPath(new URL('../demo-target/', import.meta.url));
export const DEFAULT_REPORTS_DIR = fileURLToPath(new URL('../packages/demo-fixtures/reports/', import.meta.url));

export const DEFAULT_CONTRACT_FIXTURES_DIR = fileURLToPath(
  new URL('../packages/analysis-contracts/fixtures/valid/', import.meta.url),
);

export function listContractFixtures(dir = DEFAULT_CONTRACT_FIXTURES_DIR): string[] {
  return readdirSync(dir)
    .filter((name) => name.endsWith('.json'))
    .sort()
    .map((name) => join(dir, name));
}

export const DEFAULT_REPO_ROOT = fileURLToPath(new URL('../', import.meta.url));

/**
 * Every report-shaped JSON file tracked in the repository, with the scope its
 * location puts it in. Untracked-but-not-ignored files are listed too, so a
 * report added in this working tree is swept before it is ever committed.
 */
export function listRepositoryReports(repoRoot = DEFAULT_REPO_ROOT): { path: string; scope: ReportScope }[] {
  const listed = execFileSync('git', ['ls-files', '-z', '--cached', '--others', '--exclude-standard'], {
    cwd: repoRoot,
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
  });
  const found: { path: string; scope: ReportScope }[] = [];
  for (const name of listed.split('\0').filter(Boolean)) {
    if (!name.endsWith('.json')) continue;
    const abs = join(repoRoot, name);
    if (!existsSync(abs)) continue;
    let parsed: unknown;
    try {
      parsed = JSON.parse(readFileSync(abs, 'utf8'));
    } catch {
      continue; // not our business: other checks and the build catch broken JSON
    }
    if (isReportShaped(parsed)) found.push({ path: name, scope: reportScope(name) });
  }
  return found.sort((a, b) => a.path.localeCompare(b.path));
}

export function listReportFiles(dir = DEFAULT_REPORTS_DIR): string[] {
  return readdirSync(dir)
    .filter((name) => name.endsWith('.json'))
    .sort()
    .map((name) => join(dir, name));
}

function main(): void {
  const args = process.argv.slice(2);
  const write = args.includes('--write');
  const paths = args.filter((arg) => arg !== '--write');
  const reports = paths.length > 0 ? paths.map((p) => resolve(p)) : listReportFiles();
  const root = DEFAULT_FIXTURE_ROOT;
  let failures = 0;

  for (const file of reports) {
    const label = relative(process.cwd(), file) || file;

    if (write) {
      const restamped = restampRevision(readFileSync(file, 'utf8'), fixtureRevision(root));
      if (restamped !== undefined) {
        writeFileSync(file, restamped);
        console.log(`${label}: re-stamped the revision`);
      }
      const { report: next, refilled } = refillExcerpts(root, JSON.parse(readFileSync(file, 'utf8')));
      if (refilled.length > 0) {
        writeFileSync(file, `${JSON.stringify(next, null, 2)}\n`);
        console.log(`${label}: refilled ${refilled.length} excerpt(s): ${refilled.join(', ')}`);
      }
    }

    const current = JSON.parse(readFileSync(file, 'utf8'));
    const issues = checkEvidence(root, current);
    if (issues.length === 0) {
      const count = Array.isArray(current.evidence) ? current.evidence.length : 0;
      console.log(`${label}: ${count} evidence entries match the fixture root`);
      continue;
    }
    failures += issues.length;
    for (const issue of issues) {
      console.error(`[${issue.code}]${issue.evidenceId ? ` ${issue.evidenceId}:` : ''} ${issue.message}`);
    }
    console.error(`${label}: ${issues.length} issue(s)`);
  }

  // A report lives in one of two places, and each place means something. Only
  // sweep when checking the whole set: an explicit path is the caller's choice.
  if (paths.length === 0) {
    const swept = listRepositoryReports();
    for (const { path, scope } of swept) {
      if (scope === 'unscoped') {
        failures += 1;
        console.error(
          `[unscoped-report] ${path}: a report belongs in packages/demo-fixtures/reports/, where its ` +
            'evidence is checked, or in packages/analysis-contracts/fixtures/, where it illustrates the schema',
        );
        continue;
      }
      if (scope !== 'contract') continue;
      const issues = checkContractFixture(root, JSON.parse(readFileSync(join(DEFAULT_REPO_ROOT, path), 'utf8')));
      failures += issues.length;
      for (const issue of issues) {
        console.error(`[${issue.code}]${issue.evidenceId ? ` ${issue.evidenceId}:` : ''} ${path}: ${issue.message}`);
      }
    }
    const contracts = swept.filter((entry) => entry.scope === 'contract').length;
    if (failures === 0) {
      console.log(`${contracts} contract fixture(s) illustrate the schema and resolve to nothing real`);
    }
  }

  if (failures > 0) process.exitCode = 1;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
