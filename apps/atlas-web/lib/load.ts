import { validateReport, type InvestigationReport, type ValidationIssue } from '@atlas/analysis-contracts';

export type LoadedReport =
  | { kind: 'invalid'; issues: ValidationIssue[] }
  | { kind: 'failed'; report: InvestigationReport }
  | { kind: 'partial'; report: InvestigationReport }
  | { kind: 'completed'; report: InvestigationReport };

/** The only way a report reaches the UI: validated first, never repaired. */
export function loadReport(input: unknown): LoadedReport {
  const result = validateReport(input);
  if (!result.ok) return { kind: 'invalid', issues: result.issues };
  return { kind: result.report.status, report: result.report };
}
