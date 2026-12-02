import type { HistoryEntry } from '../lib/workspace-state';
import { SectionTitle } from './tags';
import type { PanelProps, Source } from './workspace';

const OUTCOME_TEXT: Record<HistoryEntry['outcome'], { text: string; style: string }> = {
  running: { text: 'Replaying', style: 'text-verify' },
  completed: { text: 'Completed', style: 'text-ok' },
  partial: { text: 'Partial', style: 'text-review' },
  failed: { text: 'Failed', style: 'text-risk' },
  stopped: { text: 'Stopped', style: 'text-faint' },
};

function SourceButton({ source, active, onSelect }: { source: Source; active: boolean; onSelect: () => void }) {
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={active}
      className={`w-full rounded border px-2.5 py-1.5 text-left ${
        active ? 'border-verify/70 bg-verify/10' : 'border-transparent hover:bg-raised'
      }`}
    >
      <span className="block text-[13px] font-medium text-text">{source.label}</span>
      <span className="block text-xs leading-snug text-muted">{source.description}</span>
    </button>
  );
}

export function LeftRail({ vm, state, dispatch, sources }: PanelProps & { sources: readonly Source[]; onAnalyze: () => void }) {
  const [workOrder, ...fixtures] = sources;
  const request = vm.report?.input.request;
  return (
    <nav aria-label="Work orders and runs" className="min-h-0 space-y-5 overflow-y-auto border-r border-line bg-panel px-3 py-3 max-[760px]:border-r-0 max-[760px]:border-b">
      <section className="space-y-1.5">
        <SectionTitle>Work orders</SectionTitle>
        {workOrder && (
          <SourceButton
            source={workOrder}
            active={state.source === workOrder.id}
            onSelect={() => dispatch({ type: 'select-source', source: workOrder.id })}
          />
        )}
      </section>

      {request && (
        <section aria-label="Selected ticket" className="space-y-2">
          <SectionTitle>Selected ticket</SectionTitle>
          <div className="space-y-2 text-xs leading-relaxed text-muted">
            <p className="text-[13px] font-medium leading-snug text-text">
              <span className="font-mono text-xs text-faint">{request.id}</span> {request.title}
            </p>
            <p>{request.description}</p>
            <details className="group">
              <summary className="cursor-pointer text-text hover:text-verify">
                Acceptance criteria ({request.acceptanceCriteria.length})
              </summary>
              <ol className="mt-1.5 list-decimal space-y-1 pl-4">
                {request.acceptanceCriteria.map((ac) => (
                  <li key={ac.id}>{ac.text}</li>
                ))}
              </ol>
            </details>
            <dl className="grid grid-cols-[auto_1fr] gap-x-2 gap-y-0.5">
              <dt className="text-faint">Revision</dt>
              <dd className="font-mono break-all">{vm.report?.input.repositoryRevision}</dd>
              <dt className="text-faint">Ticket version</dt>
              <dd>{request.revision}</dd>
            </dl>
            {vm.report && vm.report.assumptions.length > 0 && (
              <details>
                <summary className="cursor-pointer text-text hover:text-verify">
                  Assumptions ({vm.report.assumptions.length})
                </summary>
                <ul className="mt-1.5 list-disc space-y-1 pl-4">
                  {vm.report.assumptions.map((a) => (
                    <li key={a}>{a}</li>
                  ))}
                </ul>
              </details>
            )}
          </div>
        </section>
      )}

      <section className="space-y-1.5">
        <SectionTitle count={state.history.length}>Run history</SectionTitle>
        {state.history.length === 0 ? (
          <p className="text-xs text-faint">No runs yet in this session.</p>
        ) : (
          <ol className="space-y-1 text-xs">
            {state.history.map((h) => {
              const outcome = OUTCOME_TEXT[h.outcome];
              return (
                <li key={h.seq} className="flex items-baseline justify-between gap-2">
                  <span className="truncate text-muted" title={h.runId}>
                    Replay {h.seq} <span className="text-faint">{sources.find((s) => s.id === h.source)?.label}</span>
                  </span>
                  <span className={outcome.style}>{outcome.text}</span>
                </li>
              );
            })}
          </ol>
        )}
      </section>

      <section className="space-y-1.5">
        <SectionTitle>State fixtures</SectionTitle>
        <p className="text-xs text-faint">Variants of the same recording, for reviewing non-happy states.</p>
        {fixtures.map((source) => (
          <SourceButton
            key={source.id}
            source={source}
            active={state.source === source.id}
            onSelect={() => dispatch({ type: 'select-source', source: source.id })}
          />
        ))}
      </section>
    </nav>
  );
}
