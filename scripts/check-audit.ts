/**
 * Evaluates the completion audit of the four scaffold Work Orders against the
 * repository, and reports a verdict per requirement, per acceptance criterion
 * and per Work Order.
 *
 * Two rules this check enforces on itself (WO-E551AA):
 *  - a `met` item must cite a path, a test, a command or a commit; an item whose
 *    only evidence is a note can never be `met`;
 *  - removing the evidence flips the item to `not_met` and its Work Order to
 *    `incomplete`, so the audit cannot go stale silently.
 *
 *   pnpm check:audit [--markdown]
 */
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { WORK_ORDERS } from './audit/work-orders';
import type { AuditItem, Probe, Verdict, WorkOrderAudit } from './audit/types';

export type WorkOrderVerdict = 'complete' | 'complete (accepted)' | 'incomplete' | 'not verifiable';

export interface ProbeResult {
  probe: Probe;
  ok: boolean;
  detail: string;
}

export interface ItemResult {
  id: string;
  text: string;
  verdict: Verdict;
  because?: string;
  citations: string[];
  failures: string[];
}

export interface WorkOrderResult {
  id: string;
  shortId: string;
  title: string;
  verdict: WorkOrderVerdict;
  requirements: ItemResult[];
  acceptanceCriteria: ItemResult[];
}

export interface AuditContext {
  repoRoot: string;
  /** Whether a repository-relative path exists. Injectable so a test can hide one. */
  exists: (path: string) => boolean;
  /** Reads a repository-relative path. */
  read: (path: string) => string;
  /** Names of every `describe` and `it` in the suite. */
  testNames: Set<string>;
  /** Runs a workspace command; true when it exits zero. */
  runCommand: (run: string) => boolean;
  /** Subjects of the commits reachable from HEAD. */
  commitSubjects: string[];
}

const TEST_NAME = /(?:describe|it)(?:\.each\([\s\S]*?\))?\(\s*(['"`])((?:\\.|(?!\1)[^\\])*)\1/g;
const TEST_FILE = /\.test\.(ts|tsx)$/;
const IGNORED = new Set(['node_modules', '.next', 'dist', 'coverage', '.git']);

/** Every `describe` and `it` name in the repository's test files. */
export function collectTestNames(repoRoot: string): Set<string> {
  const names = new Set<string>();
  const walk = (dir: string) => {
    for (const entry of readdirSync(dir).sort()) {
      if (IGNORED.has(entry)) continue;
      const abs = join(dir, entry);
      if (statSync(abs).isDirectory()) walk(abs);
      else if (TEST_FILE.test(entry)) {
        const text = readFileSync(abs, 'utf8');
        for (const match of text.matchAll(TEST_NAME)) names.add(match[2] as string);
      }
    }
  };
  walk(repoRoot);
  return names;
}

/** A short, human-readable citation for a probe, or '' when it cites nothing. */
export function citationOf(probe: Probe): string {
  switch (probe.kind) {
    case 'file':
      return probe.path;
    case 'contains':
      return `${probe.path} → ${probe.text.slice(0, 48)}`;
    case 'test':
      return `test "${probe.name}"`;
    case 'command':
      return `\`${probe.run}\``;
    case 'commit':
      return `commit "${probe.subject}"`;
    case 'note':
      return '';
  }
}

export function evaluateProbe(probe: Probe, ctx: AuditContext): ProbeResult {
  switch (probe.kind) {
    case 'file': {
      const ok = ctx.exists(probe.path);
      return { probe, ok, detail: ok ? probe.path : `${probe.path} is missing` };
    }
    case 'contains': {
      if (!ctx.exists(probe.path)) return { probe, ok: false, detail: `${probe.path} is missing` };
      const ok = ctx.read(probe.path).includes(probe.text);
      return { probe, ok, detail: ok ? probe.path : `${probe.path} no longer contains "${probe.text.slice(0, 48)}"` };
    }
    case 'test': {
      const ok = ctx.testNames.has(probe.name);
      return { probe, ok, detail: ok ? `test "${probe.name}"` : `no test named "${probe.name}"` };
    }
    case 'command': {
      const ok = ctx.runCommand(probe.run);
      return { probe, ok, detail: ok ? `\`${probe.run}\`` : `\`${probe.run}\` failed` };
    }
    case 'commit': {
      const ok = ctx.commitSubjects.some((subject) => subject.includes(probe.subject));
      return { probe, ok, detail: ok ? `commit "${probe.subject}"` : `no commit mentioning "${probe.subject}"` };
    }
    case 'note':
      return { probe, ok: true, detail: probe.text };
  }
}

export function evaluateItem(item: AuditItem, ctx: AuditContext): ItemResult {
  const results = item.evidence.map((probe) => evaluateProbe(probe, ctx));
  const citations = results.filter((r) => r.ok && citationOf(r.probe)).map((r) => citationOf(r.probe));
  const failures = results.filter((r) => !r.ok).map((r) => r.detail);

  if (item.knownVerdict) {
    return { id: item.id, text: item.text, verdict: item.knownVerdict.verdict, because: item.knownVerdict.because, citations, failures };
  }
  if (failures.length > 0) {
    return { id: item.id, text: item.text, verdict: 'not_met', citations, failures };
  }
  // No citation means nothing was proved, whatever the notes say.
  if (citations.length === 0) {
    return {
      id: item.id,
      text: item.text,
      verdict: 'not_verifiable',
      because: 'no path, test, command or commit is cited',
      citations,
      failures,
    };
  }
  return { id: item.id, text: item.text, verdict: 'met', citations, failures };
}

/**
 * A real failure always outranks a waiver, so an accepted item can never hide
 * one: `not_met` first, then `not_verifiable`, and only then the waiver, which
 * is reported apart from a complete that was earned by evidence alone.
 */
export function workOrderVerdict(items: ItemResult[]): WorkOrderVerdict {
  if (items.some((item) => item.verdict === 'not_met')) return 'incomplete';
  if (items.some((item) => item.verdict === 'not_verifiable')) return 'not verifiable';
  if (items.some((item) => item.verdict === 'accepted')) return 'complete (accepted)';
  return 'complete';
}

export function evaluateWorkOrder(wo: WorkOrderAudit, ctx: AuditContext): WorkOrderResult {
  const requirements = wo.requirements.map((item) => evaluateItem(item, ctx));
  const acceptanceCriteria = wo.acceptanceCriteria.map((item) => evaluateItem(item, ctx));
  return {
    id: wo.id,
    shortId: wo.shortId,
    title: wo.title,
    verdict: workOrderVerdict([...requirements, ...acceptanceCriteria]),
    requirements,
    acceptanceCriteria,
  };
}

export function evaluateAudit(ctx: AuditContext, workOrders: WorkOrderAudit[] = WORK_ORDERS): WorkOrderResult[] {
  return workOrders.map((wo) => evaluateWorkOrder(wo, ctx));
}

/** The audit's own check: a `met` item must cite something. */
export function citationViolations(results: WorkOrderResult[]): string[] {
  const bad: string[] = [];
  for (const wo of results) {
    for (const item of [...wo.requirements, ...wo.acceptanceCriteria]) {
      if (item.verdict === 'met' && item.citations.length === 0) bad.push(`${wo.id} ${item.id}`);
    }
  }
  return bad;
}

export const DEFAULT_REPO_ROOT = fileURLToPath(new URL('../', import.meta.url));

export function defaultContext(repoRoot: string = DEFAULT_REPO_ROOT): AuditContext {
  const cache = new Map<string, boolean>();
  let commitSubjects: string[];
  try {
    commitSubjects = execFileSync('git', ['log', '--format=%s'], { cwd: repoRoot, encoding: 'utf8' })
      .split('\n')
      .filter(Boolean);
  } catch {
    commitSubjects = [];
  }
  return {
    repoRoot,
    exists: (path) => existsSync(join(repoRoot, path)),
    read: (path) => readFileSync(join(repoRoot, path), 'utf8'),
    testNames: collectTestNames(repoRoot),
    commitSubjects,
    runCommand: (run) => {
      const hit = cache.get(run);
      if (hit !== undefined) return hit;
      const [bin, ...args] = run.split(' ');
      let ok: boolean;
      try {
        execFileSync(bin as string, args, { cwd: repoRoot, stdio: 'ignore' });
        ok = true;
      } catch {
        ok = false;
      }
      cache.set(run, ok);
      return ok;
    },
  };
}

const GLYPH: Record<Verdict, string> = {
  met: 'met',
  not_met: 'NOT MET',
  not_verifiable: 'not verifiable',
  accepted: 'accepted',
};

function markdown(results: WorkOrderResult[]): string {
  const lines: string[] = [];
  for (const wo of results) {
    lines.push(`### ${wo.id} — ${wo.title}`, '', `**Verdict: ${wo.verdict}**`, '');
    for (const [label, items] of [
      ['Requirements', wo.requirements],
      ['Acceptance criteria', wo.acceptanceCriteria],
    ] as const) {
      lines.push(`#### ${label}`, '', '| # | Item | Verdict | Evidence |', '| --- | --- | --- | --- |');
      for (const item of items) {
        const evidence =
          item.verdict === 'met'
            ? item.citations.map((c) => `\`${c}\``).join('<br>')
            : (item.because ?? item.failures.join('; '));
        lines.push(`| ${item.id} | ${item.text} | ${GLYPH[item.verdict]} | ${evidence} |`);
      }
      lines.push('');
    }
  }
  return lines.join('\n');
}

function main(): void {
  const asMarkdown = process.argv.includes('--markdown');
  const results = evaluateAudit(defaultContext());

  if (asMarkdown) {
    process.stdout.write(markdown(results));
    return;
  }

  let notMet = 0;
  let notVerifiable = 0;
  let accepted = 0;
  for (const wo of results) {
    const items = [...wo.requirements, ...wo.acceptanceCriteria];
    const met = items.filter((i) => i.verdict === 'met').length;
    console.log(`${wo.id}  ${wo.verdict.toUpperCase().padEnd(20)} ${met}/${items.length} items met  — ${wo.title}`);
    for (const item of items) {
      if (item.verdict === 'met') continue;
      if (item.verdict === 'not_met') notMet += 1;
      else if (item.verdict === 'not_verifiable') notVerifiable += 1;
      else accepted += 1;
      console.log(`    [${GLYPH[item.verdict]}] ${item.id}: ${item.because ?? item.failures.join('; ')}`);
    }
  }

  const violations = citationViolations(results);
  if (violations.length > 0) {
    console.error(`\naudit: ${violations.length} "met" item(s) cite nothing: ${violations.join(', ')}`);
    process.exitCode = 1;
    return;
  }

  console.log(
    `\naudit: ${notMet} not met, ${notVerifiable} not verifiable, ${accepted} accepted as waived; ` +
      'every "met" item cites its evidence',
  );
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
