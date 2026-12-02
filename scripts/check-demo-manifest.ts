/**
 * Checks that every entry of the demo-target architecture manifest resolves to a
 * real file, exported symbol or declared business rule (spec §7.1).
 *
 * Read-only: it never writes inside the fixture root.
 *
 *   pnpm check:manifest [fixtureRoot]   # defaults to demo-target/
 */
import { existsSync, readdirSync, readFileSync, realpathSync, statSync } from 'node:fs';
import { isAbsolute, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import ts from 'typescript';
import { EDGE_RELATIONS } from '@atlas/analysis-contracts';

export const MANIFEST_FILE = 'atlas-manifest.json';

export type FileRef = { file: string; symbol?: string };
export type RuleRef = { rule: string };
export type ManifestRef = FileRef | RuleRef;

export interface ManifestEntry {
  id: string;
  relation: string;
  provenance: string;
  from: ManifestRef;
  to: ManifestRef;
  note?: string;
}

export interface ArchitectureManifest {
  version: number;
  rules: { id: string; summary: string }[];
  entries: ManifestEntry[];
}

export type ManifestIssueCode =
  | 'invalid-manifest'
  | 'invalid-entry'
  | 'duplicate-id'
  | 'unknown-relation'
  | 'path-outside-root'
  | 'missing-file'
  | 'missing-symbol'
  | 'unknown-rule'
  | 'rule-not-annotated'
  | 'undeclared-rule-annotation'
  | 'uncovered-test-file';

export interface ManifestIssue {
  code: ManifestIssueCode;
  entryId?: string;
  message: string;
}

const SOURCE_EXTENSIONS = /\.(ts|tsx)$/;
const TEST_FILE = /\.test\.(ts|tsx)$/;
const TESTS_DIR = 'tests';
const IGNORED_DIRS = new Set(['node_modules', '.next', 'dist', 'coverage']);

interface SymbolInfo {
  rules: Set<string>;
}

/** Exported top-level declarations of a file and the `@rule` tags on each. */
function exportedSymbols(absPath: string): Map<string, SymbolInfo> {
  const text = readFileSync(absPath, 'utf8');
  const kind = absPath.endsWith('.tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS;
  const source = ts.createSourceFile(absPath, text, ts.ScriptTarget.Latest, true, kind);
  const symbols = new Map<string, SymbolInfo>();

  const isExported = (node: ts.Node) =>
    ts.canHaveModifiers(node) && (ts.getModifiers(node) ?? []).some((m) => m.kind === ts.SyntaxKind.ExportKeyword);

  const rulesOf = (node: ts.Node) =>
    new Set(
      ts
        .getJSDocTags(node)
        .filter((tag) => tag.tagName.text === 'rule')
        .map((tag) => (ts.getTextOfJSDocComment(tag.comment) ?? '').trim())
        .filter(Boolean),
    );

  for (const statement of source.statements) {
    if (!isExported(statement)) continue;
    if (
      (ts.isFunctionDeclaration(statement) ||
        ts.isInterfaceDeclaration(statement) ||
        ts.isTypeAliasDeclaration(statement) ||
        ts.isClassDeclaration(statement) ||
        ts.isEnumDeclaration(statement)) &&
      statement.name
    ) {
      symbols.set(statement.name.text, { rules: rulesOf(statement) });
    } else if (ts.isVariableStatement(statement)) {
      for (const declaration of statement.declarationList.declarations) {
        if (ts.isIdentifier(declaration.name)) symbols.set(declaration.name.text, { rules: rulesOf(declaration) });
      }
    }
  }
  return symbols;
}

function listSourceFiles(root: string, dir = root): string[] {
  const out: string[] = [];
  for (const name of readdirSync(dir).sort()) {
    if (IGNORED_DIRS.has(name)) continue;
    const abs = join(dir, name);
    const stat = statSync(abs);
    if (stat.isDirectory()) out.push(...listSourceFiles(root, abs));
    else if (SOURCE_EXTENSIONS.test(name)) out.push(relative(root, abs).split(sep).join('/'));
  }
  return out;
}

function isFileRef(ref: ManifestRef): ref is FileRef {
  return typeof (ref as FileRef).file === 'string';
}

function isRuleRef(ref: ManifestRef): ref is RuleRef {
  return typeof (ref as RuleRef).rule === 'string';
}

function isRef(value: unknown): value is ManifestRef {
  if (!value || typeof value !== 'object') return false;
  const ref = value as Record<string, unknown>;
  if (typeof ref.rule === 'string') return ref.file === undefined && ref.symbol === undefined;
  return typeof ref.file === 'string' && (ref.symbol === undefined || typeof ref.symbol === 'string');
}

/** Validates the manifest against the fixture root. Returns an empty list when everything resolves. */
export function checkManifest(fixtureRoot: string, manifest: unknown): ManifestIssue[] {
  const issues: ManifestIssue[] = [];
  const root = realpathSync(fixtureRoot);

  const m = manifest as Partial<ArchitectureManifest> | null;
  if (!m || typeof m !== 'object' || !Array.isArray(m.entries) || !Array.isArray(m.rules)) {
    return [{ code: 'invalid-manifest', message: 'manifest must be an object with "rules" and "entries" arrays' }];
  }

  const knownRules = new Set(m.rules.map((rule) => rule?.id).filter((id): id is string => typeof id === 'string'));
  const relations = new Set<string>(EDGE_RELATIONS);
  const symbolCache = new Map<string, Map<string, SymbolInfo>>();
  const seenIds = new Set<string>();
  const declaredEnforcement = new Set<string>();
  const coveredTestFiles = new Set<string>();

  /** Resolves a relative path inside the root, or reports why it can't. */
  const resolveFile = (entryId: string, file: string): string | undefined => {
    if (isAbsolute(file) || file.includes('\\') || file.split('/').includes('..')) {
      issues.push({ code: 'path-outside-root', entryId, message: `"${file}" must be a relative path inside the fixture root` });
      return undefined;
    }
    const abs = resolve(root, file);
    if (!existsSync(abs) || !statSync(abs).isFile()) {
      issues.push({ code: 'missing-file', entryId, message: `"${file}" does not exist` });
      return undefined;
    }
    const real = realpathSync(abs);
    if (real !== root && !real.startsWith(root + sep)) {
      issues.push({ code: 'path-outside-root', entryId, message: `"${file}" resolves outside the fixture root` });
      return undefined;
    }
    return real;
  };

  const symbolsOf = (abs: string) => {
    let symbols = symbolCache.get(abs);
    if (!symbols) {
      symbols = exportedSymbols(abs);
      symbolCache.set(abs, symbols);
    }
    return symbols;
  };

  /** Returns the symbol info for a file ref (or null for a bare file ref) when it resolves. */
  const resolveFileRef = (entryId: string, ref: FileRef): SymbolInfo | null | undefined => {
    const abs = resolveFile(entryId, ref.file);
    if (!abs) return undefined;
    if (ref.symbol === undefined) return null;
    const info = symbolsOf(abs).get(ref.symbol);
    if (!info) {
      issues.push({ code: 'missing-symbol', entryId, message: `"${ref.file}" has no exported symbol "${ref.symbol}"` });
      return undefined;
    }
    return info;
  };

  for (const raw of m.entries) {
    const entry = raw as Partial<ManifestEntry> | null;
    const entryId = typeof entry?.id === 'string' ? entry.id : undefined;
    if (!entry || !entryId || typeof entry.relation !== 'string' || !isRef(entry.from) || !isRef(entry.to)) {
      issues.push({ code: 'invalid-entry', ...(entryId ? { entryId } : {}), message: 'entry needs a string id, relation, and valid from/to refs' });
      continue;
    }
    if (seenIds.has(entryId)) issues.push({ code: 'duplicate-id', entryId, message: `id "${entryId}" is used twice` });
    seenIds.add(entryId);

    if (entry.provenance !== 'declared') {
      issues.push({ code: 'invalid-entry', entryId, message: 'provenance must be "declared"' });
    }
    if (!relations.has(entry.relation)) {
      issues.push({ code: 'unknown-relation', entryId, message: `relation "${entry.relation}" is not one of ${[...relations].join(', ')}` });
      continue;
    }
    if (!isFileRef(entry.from)) {
      issues.push({ code: 'invalid-entry', entryId, message: '"from" must reference a file' });
      continue;
    }

    if (entry.relation === 'enforces') {
      if (!isRuleRef(entry.to)) {
        issues.push({ code: 'invalid-entry', entryId, message: 'an "enforces" entry must point to a rule' });
        continue;
      }
      const rule = entry.to.rule;
      if (!knownRules.has(rule)) issues.push({ code: 'unknown-rule', entryId, message: `rule "${rule}" is not declared in the manifest` });
      if (entry.from.symbol === undefined) {
        issues.push({ code: 'invalid-entry', entryId, message: 'an "enforces" entry must name the enforcing symbol' });
        continue;
      }
      const info = resolveFileRef(entryId, entry.from);
      if (info && !info.rules.has(rule)) {
        issues.push({ code: 'rule-not-annotated', entryId, message: `"${entry.from.file}#${entry.from.symbol}" has no @rule ${rule} annotation` });
      }
      declaredEnforcement.add(`${entry.from.file}#${entry.from.symbol}#${rule}`);
      continue;
    }

    if (!isFileRef(entry.to)) {
      issues.push({ code: 'invalid-entry', entryId, message: `a "${entry.relation}" entry must point to a file` });
      continue;
    }
    if (entry.relation === 'covers' && !TEST_FILE.test(entry.from.file)) {
      issues.push({ code: 'invalid-entry', entryId, message: `"covers" must start from a test file, got "${entry.from.file}"` });
    }
    const fromOk = resolveFileRef(entryId, entry.from) !== undefined;
    resolveFileRef(entryId, entry.to);
    if (entry.relation === 'covers' && fromOk) coveredTestFiles.add(entry.from.file);
  }

  // Completeness: every @rule annotation and every test file must be declared.
  for (const file of listSourceFiles(root)) {
    if (file.startsWith(`${TESTS_DIR}/`)) {
      if (TEST_FILE.test(file) && !coveredTestFiles.has(file)) {
        issues.push({ code: 'uncovered-test-file', message: `test file "${file}" has no "covers" entry` });
      }
      continue;
    }
    for (const [symbol, info] of symbolsOf(join(root, file))) {
      for (const rule of info.rules) {
        if (!declaredEnforcement.has(`${file}#${symbol}#${rule}`)) {
          issues.push({ code: 'undeclared-rule-annotation', message: `"${file}#${symbol}" is annotated @rule ${rule} but has no "enforces" entry` });
        }
      }
    }
  }

  return issues;
}

export function loadManifest(fixtureRoot: string): unknown {
  return JSON.parse(readFileSync(join(fixtureRoot, MANIFEST_FILE), 'utf8'));
}

export const DEFAULT_FIXTURE_ROOT = fileURLToPath(new URL('../demo-target/', import.meta.url));

function main(): void {
  const root = resolve(process.argv[2] ?? DEFAULT_FIXTURE_ROOT);
  const manifest = loadManifest(root);
  const issues = checkManifest(root, manifest);
  const count = (manifest as ArchitectureManifest).entries?.length ?? 0;
  if (issues.length === 0) {
    console.log(`atlas-manifest: ${count} entries resolve in ${relative(process.cwd(), root) || '.'}`);
    return;
  }
  for (const issue of issues) console.error(`[${issue.code}]${issue.entryId ? ` ${issue.entryId}:` : ''} ${issue.message}`);
  console.error(`atlas-manifest: ${issues.length} issue(s)`);
  process.exitCode = 1;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
