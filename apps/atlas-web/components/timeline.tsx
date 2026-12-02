import type { RunEvent } from '@atlas/analysis-contracts';
import { useEffect, useRef } from 'react';
import type { PanelProps } from './workspace';

const STATUS: Record<RunEvent['status'], { glyph: string; text: string; style: string }> = {
  started: { glyph: '▷', text: 'Started', style: 'text-verify' },
  progress: { glyph: '…', text: 'In progress', style: 'text-muted' },
  completed: { glyph: '✓', text: 'Done', style: 'text-ok' },
  failed: { glyph: '✕', text: 'Failed', style: 'text-risk' },
};

export function Timeline({ vm, state, dispatch, onSkip }: PanelProps & { onSkip: () => void }) {
  const listRef = useRef<HTMLOListElement>(null);
  const played = vm.playedEvents;
  const total = vm.events.length;
  const running = vm.status === 'running';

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
              <li
                key={event.id}
                aria-current={current ? 'step' : undefined}
                className={`atlas-reveal w-[232px] shrink-0 rounded-md border px-2.5 py-1.5 text-xs ${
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
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
