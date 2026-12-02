/** Stable codes for every rule a report can break. */
export const VALIDATION_RULES = [
  'schema',
  'duplicate-id',
  'unknown-reference',
  'invalid-line-range',
  'invalid-evidence-path',
  'path-discontinuity',
  'path-orientation',
  'plan-cycle',
  'mode-provenance',
  'confirmed-without-evidence',
  'duplicate-event-sequence',
] as const;

export type ValidationRule = (typeof VALIDATION_RULES)[number];

export type EntityType =
  | 'report'
  | 'acceptanceCriterion'
  | 'node'
  | 'edge'
  | 'evidence'
  | 'finding'
  | 'test'
  | 'behavior'
  | 'planStep'
  | 'event';

export interface ValidationIssue {
  rule: ValidationRule;
  entityType: EntityType;
  /** Id of the offending entity; the report's runId (or `'report'`) for report-level issues. */
  entityId: string;
  /** Dotted field path within the entity, e.g. `paths[0].edgeIds[1]`. */
  field?: string;
  message: string;
}

export function formatIssue(issue: ValidationIssue): string {
  const field = issue.field ? `.${issue.field}` : '';
  return `[${issue.rule}] ${issue.entityType} "${issue.entityId}"${field}: ${issue.message}`;
}

export function formatIssues(issues: readonly ValidationIssue[]): string {
  return issues.map(formatIssue).join('\n');
}
