/**
 * Cross-artifact ID integrity: every business rule, ticket, acceptance criterion
 * and dataset entity referenced by code, tests, tickets, scenario tables and the
 * sample reports must exist (spec §8.1 referential integrity, §10.1).
 *
 * `demo-target/docs/business-rules.md` is the source of truth for rule IDs, each
 * ticket for its own acceptance criteria, and `data/dataset.json` for entities.
 *
 *   pnpm check:ids
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

export type IdIssueCode =
  | 'invalid-fixture'
  | 'unknown-rule'
  | 'unknown-ticket'
  | 'unknown-acceptance-criterion'
  | 'acceptance-criteria-mismatch'
  | 'unknown-entity'
  | 'request-revision-mismatch'
  | 'contract-fixture-claims-ticket';

export interface IdIssue {
  code: IdIssueCode;
  where: string;
  message: string;
}

export interface AcceptanceCriterion {
  id: string;
  text: string;
}

export interface TicketFile {
  file: string;
  changeRequest: { id: string; acceptanceCriteria: AcceptanceCriterion[]; revision: number };
  meta?: {
    ruleIds?: string[];
    entityIds?: { regions?: string[]; pharmacies?: string[]; users?: string[]; requests?: string[] };
  };
}

export interface ScenarioFile {
  file: string;
  changeRequestId: string;
  rows: {
    id: string;
    actorId?: string;
    homePharmacyId?: string;
    targetPharmacyId?: string;
    requestId?: string;
    ruleIds?: string[];
    acceptanceCriteriaIds?: string[];
  }[];
}

export interface ReportFile {
  file: string;
  report: {
    input: { request: { id: string; acceptanceCriteria: AcceptanceCriterion[]; revision: number } };
    nodes: { id: string; kind: string; label: string }[];
    tests: { id: string; acceptanceCriteriaIds?: string[] }[];
    behavior: { id: string; acceptanceCriteriaIds?: string[] }[];
  };
}

/**
 * A report fixture of the contract package. It illustrates the schema and is
 * never checked against the dataset, so it must stay out of the dataset's id
 * namespace — otherwise it reads as a second, divergent copy of a ticket.
 */
export interface ContractFixture {
  file: string;
  requestId: string;
}

export interface Artifacts {
  rules: string[];
  tickets: TicketFile[];
  scenarios: ScenarioFile[];
  reports: ReportFile[];
  contractFixtures: ContractFixture[];
  entities: { regions: string[]; pharmacies: string[]; users: string[]; requests: string[] };
  ruleAnnotations: { file: string; rule: string }[];
}

const RULE_HEADING = /^## (BR-\d{2})\s*$/gm;
const RULE_REFERENCE = /BR-\d+/g;
const RULE_ANNOTATION = /@rule\s+(BR-\d+)/g;
const SOURCE_EXTENSIONS = /\.(ts|tsx)$/;
const IGNORED_DIRS = new Set(['node_modules', '.next', 'dist', 'coverage']);

/** Rule IDs declared by the business-rules document, in document order. */
export function declaredRules(businessRulesMarkdown: string): string[] {
  return [...businessRulesMarkdown.matchAll(RULE_HEADING)].map((match) => match[1] as string);
}

function walk(dir: string, test: RegExp, out: string[] = []): string[] {
  for (const name of readdirSync(dir).sort()) {
    if (IGNORED_DIRS.has(name)) continue;
    const abs = join(dir, name);
    if (statSync(abs).isDirectory()) walk(abs, test, out);
    else if (test.test(name)) out.push(abs);
  }
  return out;
}

/**
 * Checks every cross-artifact ID reference.
 * Returns an empty list when every referenced ID resolves.
 */
export function checkIds(artifacts: Artifacts): IdIssue[] {
  const issues: IdIssue[] = [];
  const rules = new Set(artifacts.rules);
  const ticketsById = new Map(artifacts.tickets.map((ticket) => [ticket.changeRequest.id, ticket]));
  const entities = {
    regions: new Set(artifacts.entities.regions),
    pharmacies: new Set(artifacts.entities.pharmacies),
    users: new Set(artifacts.entities.users),
    requests: new Set(artifacts.entities.requests),
  };

  if (rules.size === 0) {
    issues.push({ code: 'invalid-fixture', where: 'business-rules.md', message: 'no "## BR-xx" rule headings found' });
  }
  if (ticketsById.size === 0) {
    issues.push({ code: 'invalid-fixture', where: 'tickets', message: 'no tickets loaded' });
  }

  // Nothing checks a contract fixture against the dataset, so it must not look
  // as though something does.
  for (const fixture of artifacts.contractFixtures) {
    if (fixture.requestId !== undefined && ticketsById.has(fixture.requestId)) {
      issues.push({
        code: 'contract-fixture-claims-ticket',
        where: fixture.file,
        message:
          `input.request.id "${fixture.requestId}" is a real ticket, but this fixture illustrates the ` +
          'schema and is never checked against it; give the fixture a request id of its own',
      });
    }
  }

  const rule = (where: string, id: string) => {
    if (!rules.has(id)) issues.push({ code: 'unknown-rule', where, message: `rule "${id}" is not declared in business-rules.md` });
  };
  const entity = (where: string, kind: keyof typeof entities, id: string) => {
    if (!entities[kind].has(id)) issues.push({ code: 'unknown-entity', where, message: `${kind} id "${id}" is not in the dataset` });
  };

  // `@rule` annotations in the seeded code and its tests.
  for (const { file, rule: id } of artifacts.ruleAnnotations) rule(file, id);

  // Tickets: declared rules and dataset entities.
  for (const ticket of artifacts.tickets) {
    const where = ticket.file;
    const acIds = ticket.changeRequest.acceptanceCriteria.map((ac) => ac.id);
    if (new Set(acIds).size !== acIds.length) {
      issues.push({ code: 'invalid-fixture', where, message: 'acceptance criteria ids are not unique' });
    }
    for (const id of ticket.meta?.ruleIds ?? []) rule(where, id);
    const ids = ticket.meta?.entityIds;
    for (const id of ids?.regions ?? []) entity(where, 'regions', id);
    for (const id of ids?.pharmacies ?? []) entity(where, 'pharmacies', id);
    for (const id of ids?.users ?? []) entity(where, 'users', id);
    for (const id of ids?.requests ?? []) entity(where, 'requests', id);
  }

  // Scenario tables: ticket, rules, acceptance criteria and entities.
  for (const scenario of artifacts.scenarios) {
    const where = scenario.file;
    const ticket = ticketsById.get(scenario.changeRequestId);
    if (!ticket) {
      issues.push({ code: 'unknown-ticket', where, message: `changeRequestId "${scenario.changeRequestId}" has no ticket` });
      continue;
    }
    const acIds = new Set(ticket.changeRequest.acceptanceCriteria.map((ac) => ac.id));
    for (const row of scenario.rows) {
      const rowWhere = `${where}#${row.id}`;
      for (const id of row.ruleIds ?? []) rule(rowWhere, id);
      for (const id of row.acceptanceCriteriaIds ?? []) {
        if (!acIds.has(id)) {
          issues.push({
            code: 'unknown-acceptance-criterion',
            where: rowWhere,
            message: `"${id}" is not an acceptance criterion of ${ticket.changeRequest.id}`,
          });
        }
      }
      if (row.actorId) entity(rowWhere, 'users', row.actorId);
      if (row.homePharmacyId) entity(rowWhere, 'pharmacies', row.homePharmacyId);
      if (row.targetPharmacyId) entity(rowWhere, 'pharmacies', row.targetPharmacyId);
      if (row.requestId) entity(rowWhere, 'requests', row.requestId);
    }
  }

  // Reports: the embedded change request must be the ticket, and every reference must resolve.
  for (const { file, report } of artifacts.reports) {
    const request = report.input?.request;
    if (!request) {
      issues.push({ code: 'invalid-fixture', where: file, message: 'report has no input.request' });
      continue;
    }
    const ticket = ticketsById.get(request.id);
    if (!ticket) {
      issues.push({ code: 'unknown-ticket', where: file, message: `input.request.id "${request.id}" has no ticket` });
      continue;
    }

    const expected = ticket.changeRequest.acceptanceCriteria;
    const actual = request.acceptanceCriteria ?? [];
    if (JSON.stringify(actual) !== JSON.stringify(expected)) {
      issues.push({
        code: 'acceptance-criteria-mismatch',
        where: file,
        message: `embedded acceptance criteria differ from ${ticket.changeRequest.id}: [${actual.map((ac) => ac.id).join(', ')}] vs [${expected.map((ac) => ac.id).join(', ')}]`,
      });
    }
    if (request.revision !== ticket.changeRequest.revision) {
      issues.push({
        code: 'request-revision-mismatch',
        where: file,
        message: `revision ${request.revision} does not match ticket revision ${ticket.changeRequest.revision}`,
      });
    }

    const acIds = new Set(expected.map((ac) => ac.id));
    for (const collection of [report.tests ?? [], report.behavior ?? []]) {
      for (const item of collection) {
        for (const id of item.acceptanceCriteriaIds ?? []) {
          if (!acIds.has(id)) {
            issues.push({
              code: 'unknown-acceptance-criterion',
              where: `${file}#${item.id}`,
              message: `"${id}" is not an acceptance criterion of ${ticket.changeRequest.id}`,
            });
          }
        }
      }
    }

    // Rule nodes carry their rule id in the label, e.g. "BR-02 Regional submission scope".
    for (const node of report.nodes ?? []) {
      if (node.kind !== 'rule') continue;
      const referenced = node.label.match(RULE_REFERENCE) ?? [];
      if (referenced.length === 0) {
        issues.push({ code: 'invalid-fixture', where: `${file}#${node.id}`, message: 'a rule node must name its BR id in the label' });
      }
      for (const id of referenced) rule(`${file}#${node.id}`, id);
    }
  }

  return issues;
}

export const DEFAULT_REPO_ROOT = fileURLToPath(new URL('../', import.meta.url));

export function loadArtifacts(repoRoot: string = DEFAULT_REPO_ROOT): Artifacts {
  const at = (...parts: string[]) => join(repoRoot, ...parts);
  const readJson = <T>(file: string): T => JSON.parse(readFileSync(file, 'utf8')) as T;
  const rel = (file: string) => relative(repoRoot, file).split('\\').join('/');

  const rules = declaredRules(readFileSync(at('demo-target/docs/business-rules.md'), 'utf8'));

  const ticketsDir = at('packages/demo-fixtures/tickets');
  const tickets = readdirSync(ticketsDir)
    .filter((name) => name.endsWith('.json'))
    .sort()
    .map((name) => ({ ...readJson<TicketFile>(join(ticketsDir, name)), file: rel(join(ticketsDir, name)) }));

  const scenariosDir = at('packages/demo-fixtures/scenarios');
  const scenarios = readdirSync(scenariosDir)
    .filter((name) => name.endsWith('.json'))
    .sort()
    .map((name) => ({ ...readJson<ScenarioFile>(join(scenariosDir, name)), file: rel(join(scenariosDir, name)) }));

  const reportsDir = at('packages/demo-fixtures/reports');
  const reports = readdirSync(reportsDir)
    .filter((name) => name.endsWith('.json'))
    .sort()
    .map((name) => ({
      file: rel(join(reportsDir, name)),
      report: readJson<ReportFile['report']>(join(reportsDir, name)),
    }));

  const dataset = readJson<{
    regions: { id: string }[];
    pharmacies: { id: string }[];
    users: { userId: string }[];
    requests: { id: string }[];
    negativeIdentifiers: { pharmacies: { id: string }[]; requests: { id: string }[] };
  }>(at('packages/demo-fixtures/data/dataset.json'));

  const entities = {
    regions: dataset.regions.map((r) => r.id),
    pharmacies: [...dataset.pharmacies, ...dataset.negativeIdentifiers.pharmacies].map((p) => p.id),
    users: dataset.users.map((u) => u.userId),
    requests: [...dataset.requests, ...dataset.negativeIdentifiers.requests].map((r) => r.id),
  };

  const contractFixturesDir = at('packages/analysis-contracts/fixtures/valid');
  const contractFixtures: ContractFixture[] = readdirSync(contractFixturesDir)
    .filter((name) => name.endsWith('.json'))
    .sort()
    .map((name) => ({
      file: rel(join(contractFixturesDir, name)),
      requestId: readJson<{ input?: { request?: { id?: string } } }>(join(contractFixturesDir, name)).input?.request
        ?.id as string,
    }));

  const ruleAnnotations: { file: string; rule: string }[] = [];
  for (const file of walk(at('demo-target'), SOURCE_EXTENSIONS)) {
    const text = readFileSync(file, 'utf8');
    for (const match of text.matchAll(RULE_ANNOTATION)) ruleAnnotations.push({ file: rel(file), rule: match[1] as string });
  }

  return { rules, tickets, scenarios, reports, contractFixtures, entities, ruleAnnotations };
}

function main(): void {
  const artifacts = loadArtifacts();
  const issues = checkIds(artifacts);
  if (issues.length === 0) {
    const counts = [
      `${artifacts.rules.length} rules`,
      `${artifacts.tickets.length} tickets`,
      `${artifacts.tickets.reduce((n, t) => n + t.changeRequest.acceptanceCriteria.length, 0)} acceptance criteria`,
      `${artifacts.scenarios.reduce((n, s) => n + s.rows.length, 0)} scenario rows`,
      `${artifacts.reports.length} report(s)`,
      `${artifacts.contractFixtures.length} contract fixture(s)`,
      `${artifacts.ruleAnnotations.length} @rule annotations`,
    ];
    console.log(`ids: every reference resolves (${counts.join(', ')})`);
    return;
  }
  for (const issue of issues) console.error(`[${issue.code}] ${issue.where}: ${issue.message}`);
  console.error(`ids: ${issues.length} issue(s)`);
  process.exitCode = 1;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
