import type { InvestigationReport, OriginalMode, RunMode } from '@atlas/analysis-contracts';

/**
 * Run-mode wording (spec §6.1, §7.5). The only place that may name a live
 * CHIRON run; it is shown only when the validated report says so.
 */
export const MODE_LABEL: Record<RunMode, string> = {
  'chiron-live': 'Live CHIRON',
  'chiron-artifact': 'CHIRON-generated artifact',
  local: 'Local analysis',
  replay: 'Recorded replay',
};

export const ORIGIN_LABEL: Record<OriginalMode, string> = {
  'chiron-live': 'originally a CHIRON run',
  'chiron-artifact': 'originally a CHIRON artifact',
  local: 'originally a local analysis',
  'synthetic-fixture': 'synthetic fixture, no agent involved',
};

export function modeLabel(report: Pick<InvestigationReport, 'mode'>): string {
  return MODE_LABEL[report.mode];
}

export function originLabel(report: Pick<InvestigationReport, 'originalMode'>): string | undefined {
  return report.originalMode ? ORIGIN_LABEL[report.originalMode] : undefined;
}
