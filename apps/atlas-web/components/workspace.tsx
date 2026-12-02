'use client';

import { useEffect, useMemo, useReducer, type Dispatch } from 'react';
import { cvsDemo2841Replay, stateFixtures } from '@atlas/demo-fixtures';
import { loadReport } from '../lib/load';
import { buildReplayFrames } from '../lib/replay';
import { buildViewModel, finalOutcome, type ViewModel } from '../lib/view-model';
import { initialState, reducer, type Action, type SourceId, type WorkspaceState } from '../lib/workspace-state';
import { Header } from './header';
import { LeftRail } from './left-rail';
import { CenterPanel } from './center-panel';
import { Inspector } from './inspector';
import { Timeline } from './timeline';

export interface Source {
  id: SourceId;
  label: string;
  description: string;
  build: () => unknown;
}

/** Every source is a bundled recording; nothing here reaches a live analysis service. */
export const SOURCES: readonly Source[] = [
  {
    id: 'cvs-demo-2841',
    label: 'CVS-DEMO-2841',
    description: 'Regional admins submit for pharmacies in their region',
    build: () => cvsDemo2841Replay,
  },
  ...stateFixtures.map((f) => ({ id: f.id as SourceId, label: f.label, description: f.description, build: f.build })),
];

const STEP_MS = 700;

export interface PanelProps {
  vm: ViewModel;
  state: WorkspaceState;
  dispatch: Dispatch<Action>;
}

export function Workspace() {
  const [state, dispatch] = useReducer(reducer, initialState);
  const source = SOURCES.find((s) => s.id === state.source) ?? SOURCES[0]!;

  const loaded = useMemo(() => loadReport(source.build()), [source]);
  const frames = useMemo(() => (loaded.kind === 'invalid' ? [] : buildReplayFrames(loaded.report)), [loaded]);
  const vm = useMemo(() => buildViewModel(loaded, state, frames), [loaded, state, frames]);
  const outcome = finalOutcome(loaded);

  // One pending timer at a time, scoped to the current run sequence; a newer
  // run or a source switch clears it, and the reducer drops stale ticks anyway.
  const { seq, phase, played } = state.run;
  useEffect(() => {
    if (phase !== 'running') return;
    const timer = window.setTimeout(() => dispatch({ type: 'tick', seq, finalOutcome: outcome }), STEP_MS);
    return () => window.clearTimeout(timer);
  }, [seq, phase, played, outcome]);

  // Escape clears the selection. Below 1100px the inspector is a drawer over the
  // centre panel, and this is how a keyboard user closes it.
  const hasSelection = state.selection !== null;
  useEffect(() => {
    if (!hasSelection) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') dispatch({ type: 'select', selection: null });
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [hasSelection]);

  const analyze = () => {
    if (loaded.kind === 'invalid') return;
    dispatch({ type: 'analyze', runId: loaded.report.runId, eventCount: loaded.report.events.length, finalOutcome: outcome });
  };
  const skip = () => dispatch({ type: 'skip', finalOutcome: outcome });

  const props: PanelProps = { vm, state, dispatch };
  return (
    <div className="grid h-dvh min-h-[560px] grid-cols-[minmax(0,1fr)] grid-rows-[auto_minmax(0,1fr)_auto] overflow-hidden max-[760px]:h-auto max-[760px]:overflow-visible">
      <Header {...props} source={source} onAnalyze={analyze} onSkip={skip} />
      <div
        className={`grid min-h-0 border-t border-line max-[760px]:grid-cols-1 ${
          state.inspectorOpen
            ? 'grid-cols-[252px_minmax(0,1fr)_344px] max-[1100px]:grid-cols-[220px_minmax(0,1fr)]'
            : 'grid-cols-[252px_minmax(0,1fr)_40px] max-[1100px]:grid-cols-[220px_minmax(0,1fr)]'
        }`}
      >
        <LeftRail {...props} sources={SOURCES} onAnalyze={analyze} />
        <CenterPanel {...props} onAnalyze={analyze} />
        <Inspector {...props} />
      </div>
      <Timeline {...props} onSkip={skip} />
    </div>
  );
}
