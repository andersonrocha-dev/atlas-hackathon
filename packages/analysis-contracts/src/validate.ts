import type { z } from 'zod';
import { checkReportIntegrity } from './integrity';
import type { EntityType, ValidationIssue } from './issues';
import { formatIssues } from './issues';
import { investigationReportSchema, type InvestigationReport } from './schemas';

export type ValidationResult =
  | { ok: true; report: InvestigationReport }
  | { ok: false; issues: ValidationIssue[] };

/**
 * Validate an untrusted report (generated, imported or fixture) before rendering.
 * Applies the schema first; integrity rules only run on a well-shaped report.
 * Never repairs input.
 */
export function validateReport(input: unknown): ValidationResult {
  const parsed = investigationReportSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, issues: parsed.error.issues.map((issue) => fromZodIssue(issue, input)) };
  }
  const issues = checkReportIntegrity(parsed.data);
  return issues.length === 0 ? { ok: true, report: parsed.data } : { ok: false, issues };
}

export class InvalidReportError extends Error {
  constructor(readonly issues: ValidationIssue[]) {
    super(`Invalid investigation report:\n${formatIssues(issues)}`);
    this.name = 'InvalidReportError';
  }
}

export function assertValidReport(input: unknown): InvestigationReport {
  const result = validateReport(input);
  if (!result.ok) throw new InvalidReportError(result.issues);
  return result.report;
}

const COLLECTION_ENTITY: Record<string, EntityType> = {
  nodes: 'node',
  edges: 'edge',
  evidence: 'evidence',
  findings: 'finding',
  tests: 'test',
  behavior: 'behavior',
  plan: 'planStep',
  events: 'event',
};

/** Map a Zod issue path such as ['findings', 2, 'severity'] to the entity that owns it. */
function fromZodIssue(issue: z.core.$ZodIssue, input: unknown): ValidationIssue {
  const path = issue.path.map((p) => (typeof p === 'symbol' ? p.toString() : p));
  const [head, index, ...rest] = path;
  const entityType = typeof head === 'string' ? COLLECTION_ENTITY[head] : undefined;

  if (entityType && typeof index === 'number') {
    const raw = readPath(input, [head as string, index]);
    const rawId = isRecord(raw) && typeof raw.id === 'string' && raw.id ? raw.id : undefined;
    return {
      rule: 'schema',
      entityType,
      entityId: rawId ?? `${head}[${index}]`,
      field: rest.length > 0 ? formatPath(rest) : undefined,
      message: issue.message,
    };
  }

  const runId = readPath(input, ['runId']);
  return {
    rule: 'schema',
    entityType: 'report',
    entityId: typeof runId === 'string' && runId ? runId : 'report',
    field: path.length > 0 ? formatPath(path) : undefined,
    message: issue.message,
  };
}

function formatPath(path: readonly (string | number)[]): string {
  return path
    .map((p, i) => (typeof p === 'number' ? `[${p}]` : i === 0 ? p : `.${p}`))
    .join('');
}

function readPath(value: unknown, path: readonly (string | number)[]): unknown {
  let current = value;
  for (const key of path) {
    if (Array.isArray(current) && typeof key === 'number') current = current[key];
    else if (isRecord(current) && typeof key === 'string') current = current[key];
    else return undefined;
  }
  return current;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
