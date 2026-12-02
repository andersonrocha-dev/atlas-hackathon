import Link from 'next/link';
import { modeLabel, originLabel } from '../lib/provenance';
import type { WorkspaceStatus } from '../lib/view-model';
import type { PanelProps, Source } from './workspace';

const STATUS_TEXT: Record<WorkspaceStatus, string> = {
  idle: 'Not analyzed yet',
  running: 'Replaying',
  completed: 'Replay completed',
  partial: 'Replay completed with gaps',
  failed: 'Run failed',
  invalid: 'Report rejected',
};

const STATUS_STYLE: Record<WorkspaceStatus, string> = {
  idle: 'text-muted border-line',
  running: 'text-verify border-verify',
  completed: 'text-ok border-ok',
  partial: 'text-review border-review',
  failed: 'text-risk border-risk',
  invalid: 'text-risk border-risk',
};

const STATUS_GLYPH: Record<WorkspaceStatus, string> = {
  idle: '○',
  running: '◐',
  completed: '✓',
  partial: '◑',
  failed: '✕',
  invalid: '✕',
};

export function Header({
  vm,
  state,
  source,
  onAnalyze,
  onSkip,
}: PanelProps & { source: Source; onAnalyze: () => void; onSkip: () => void }) {
  const report = vm.report;
  // All bundled sources are recordings. A rejected report keeps the recording label
  // but never borrows its unverified mode claim.
  const mode = report ? modeLabel(report) : 'Recorded replay';
  const origin = report ? originLabel(report) : 'mode unverified, report rejected';
  const progress =
    vm.status === 'running' ? ` — event ${Math.max(state.run.played, 1)} of ${state.run.eventCount}` : '';

  return (
    <header className="flex flex-wrap items-center gap-x-5 gap-y-2 bg-panel px-4 py-2.5">
      {/* The page heading, first in the document so heading navigation starts here
          rather than on the left rail's section headings. */}
      <h1 className="flex items-baseline gap-2 text-sm">
        <span className="font-semibold tracking-tight text-text">Atlas</span>
        <span className="text-faint" aria-hidden="true">
          /
        </span>
        <span className="text-muted">Investigations</span>
      </h1>

      <p className="rounded border border-review/60 bg-review/10 px-2 py-0.5 text-xs font-medium text-review">
        Synthetic demo environment
      </p>
      <p className="rounded border border-verify/60 bg-verify/10 px-2 py-0.5 text-xs text-verify">
        <span className="font-semibold">{mode}</span>
        {origin && <span className="text-verify/80">, {origin}</span>}
      </p>
      <Link href="/how-it-works" className="text-xs text-muted underline-offset-2 hover:text-text hover:underline">
        How it works
      </Link>

      <div className="ml-auto flex items-center gap-3">
        <p role="status" aria-live="polite" className={`rounded border px-2 py-0.5 text-xs ${STATUS_STYLE[vm.status]}`}>
          <span aria-hidden="true">{STATUS_GLYPH[vm.status]} </span>
          {STATUS_TEXT[vm.status]}
          {progress}
        </p>
        {report && state.run.seq > 0 && (
          <p className="hidden font-mono text-[11px] text-faint xl:block">
            {report.runId}, replay {state.run.seq}
          </p>
        )}
        {vm.status === 'running' ? (
          <button
            type="button"
            onClick={onSkip}
            className="rounded border border-line px-3 py-1 text-xs font-medium text-text hover:bg-raised"
          >
            Skip to end
          </button>
        ) : (
          <button
            type="button"
            onClick={onAnalyze}
            disabled={vm.status === 'invalid'}
            title={vm.status === 'invalid' ? 'This report failed validation and cannot be replayed.' : undefined}
            className="rounded bg-verify px-3 py-1 text-xs font-semibold text-ink hover:bg-verify/90 disabled:cursor-not-allowed disabled:bg-raised disabled:text-faint"
          >
            {state.run.seq > 0 && state.source === source.id && vm.status !== 'idle' ? 'Analyze again' : 'Analyze change'}
          </button>
        )}
      </div>
    </header>
  );
}
