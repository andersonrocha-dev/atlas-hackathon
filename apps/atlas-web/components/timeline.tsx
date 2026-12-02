import type { RunEvent } from '@atlas/analysis-contracts';
import { useEffect, useRef } from 'react';
import { usePrefersReducedMotion } from '../lib/use-reduced-motion';
import type { PanelProps } from './workspace';

const STATUS: Record<RunEvent['status'], { glyph: string; text: string; style: string }> = {
  started: { glyph: '▷', text: 'Started', style: 'text-verify' },
  progress: { glyph: '…', text: 'In progress', style: 'text-muted' },
  completed: { glyph: '✓', text: 'Done', style: 'text-ok' },
  failed: { glyph: '✕', text: 'Failed', style: 'text-risk' },
};

/** The bar reads the run's outcome, so colour is never the only cue. */
const BAR_STYLE: Record<string, string> = {
  running: 'bg-verify',
  completed: 'bg-ok',
  partial: 'bg-review',
  failed: 'bg-risk',
};

export function Timeline({ vm, state, dispatch, onSkip }: PanelProps & { onSkip: () => void }) {
  const listRef = useRef<HTMLOListElement>(null);
  const reduced = usePrefersReducedMotion();
  const played = vm.playedEvents;
  const total = vm.events.length;
  const running = vm.status === 'running';
  const started = vm.status !== 'idle' && vm.status !== 'invalid';
  const percent = total === 0 ? 0 : Math.round((played.length / total) * 100);

  useEffect(() => {
    const list = listRef.current;
    if (!list || !running) return;
    list.scrollTo({ left: list.scrollWidth, behavior: 'auto' });
  }, [played.length, running]);

  return (
    <section aria-label="Run timeline" className="min-w-0 border-t border-line bg-panel">
      <div className="flex items-center justify-between gap-3 px-4 pt-2">
        <h2 className="text-[13px] font-semibold text-text">
          Timeline{' '}
          <span className="font-normal text-faint tabular-nums">
            {vm.status === 'idle' || vm.status === 'invalid' ? `${total} recorded events` : `${played.length} of ${total} events`}
          </span>
        </h2>
        {running && (
          <button type="button" onClick={onSkip} className="text-xs text-verify hover:underline">
            Skip to end
          </button>
        )}
      </div>

      {started && (
        <div className="px-4 pt-1.5">
          <div
            role="progressbar"
            aria-label="Replay progress"
            aria-valuemin={0}
            aria-valuemax={total}
            aria-valuenow={played.length}
            aria-valuetext={`${played.length} of ${total} events replayed`}
            className="h-1 w-full overflow-hidden rounded-full bg-raised"
          >
            <div
              className={`h-full rounded-full ${BAR_STYLE[vm.status] ?? 'bg-calm'} ${
                reduced ? '' : 'transition-[width] duration-300 ease-out'
              } ${running && !reduced ? 'animate-pulse' : ''}`}
              style={{ width: `${percent}%` }}
            />
          </div>
        </div>
      )}

      {played.length === 0 ? (
        <p className="px-4 pt-1 pb-3 text-xs text-faint">
          {vm.status === 'invalid' ? 'Nothing was replayed because the report was rejected.' : 'Events appear here as the replay runs.'}
        </p>
      ) : (
        <ol ref={listRef} className="flex gap-2 overflow-x-auto px-4 pt-1.5 pb-2.5">
          {played.map((event, i) => {
            const current = running && i === played.length - 1;
            const s = STATUS[event.status];
            return (
              <li key={event.id} aria-current={current ? 'step' : undefined} className="flex shrink-0 items-center gap-2">
                <div
                  className={`atlas-reveal w-[232px] self-stretch rounded-md border px-2.5 py-1.5 text-xs ${
                    event.status === 'failed' ? 'border-risk/60' : current ? 'border-verify' : 'border-line'
                  }`}
                >
                  <p className="flex items-baseline justify-between gap-2">
                    <span className="truncate font-medium text-text">
                      <span className="mr-1 text-faint tabular-nums">{event.sequence + 1}.</span>
                      {event.stage}
                    </span>
                    <span className={`shrink-0 text-[11px] ${s.style}`}>
                      <span aria-hidden="true">{s.glyph} </span>
                      {s.text}
                    </span>
                  </p>
                  <p className="mt-0.5 line-clamp-2 leading-snug text-muted" title={event.message}>
                    {event.message}
                  </p>
                  {event.evidenceIds && event.evidenceIds.length > 0 && vm.report && (
                    <ul className="mt-1 flex flex-wrap gap-1" aria-label="Evidence recorded">
                      {event.evidenceIds.map((eid) => {
                        const ev = vm.report!.evidence.find((e) => e.id === eid);
                        const selected = state.selection?.type === 'evidence' && state.selection.id === eid;
                        return (
                          <li key={eid}>
                            <button
                              type="button"
                              aria-pressed={selected}
                              onClick={() => dispatch({ type: 'select', selection: { type: 'evidence', id: eid } })}
                              className={`max-w-[200px] truncate rounded border px-1 font-mono text-[10.5px] ${
                                selected ? 'border-verify text-text' : 'border-line text-faint hover:text-text'
                              }`}
                              title={ev ? `${ev.path}:${ev.startLine}–${ev.endLine}` : eid}
                            >
                              {ev ? `${ev.path.split('/').pop()}:${ev.startLine}` : eid}
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
                {i < played.length - 1 && (
                  <span aria-hidden="true" className="text-sm text-faint">
                    →
                  </span>
                )}
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
