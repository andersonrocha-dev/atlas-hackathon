/**
 * Workspace state as a pure reducer. A run is identified by its report runId
 * plus a session sequence number; ticks carry the sequence they were
 * scheduled for, so a superseded run's timer can never advance a newer one.
 */
import type { Disposition, Severity } from '@atlas/analysis-contracts';

export type SourceId = 'cvs-demo-2841' | 'state-partial' | 'state-failed' | 'state-invalid';
export type Tab = 'graph' | 'findings' | 'behavior' | 'plan';
export type Selection =
  | { type: 'node'; id: string }
  | { type: 'finding'; id: string }
  | { type: 'step'; id: string }
  | { type: 'evidence'; id: string };

export interface RunState {
  /** 0 until the first "Analyze change". */
  seq: number;
  phase: 'idle' | 'running' | 'done';
  /** Number of events played so far. */
  played: number;
  eventCount: number;
}

export interface HistoryEntry {
  seq: number;
  source: SourceId;
  runId: string;
  outcome: 'running' | 'completed' | 'partial' | 'failed' | 'stopped';
}

export interface WorkspaceState {
  source: SourceId;
  run: RunState;
  history: HistoryEntry[];
  selection: Selection | null;
  dispositions: Disposition[];
  severities: Severity[];
  tab: Tab;
  inspectorOpen: boolean;
  graphView: 'map' | 'list';
}

export type Action =
  | { type: 'select-source'; source: SourceId }
  | { type: 'analyze'; runId: string; eventCount: number; finalOutcome: 'completed' | 'partial' | 'failed' }
  | { type: 'tick'; seq: number; finalOutcome: 'completed' | 'partial' | 'failed' }
  | { type: 'skip'; finalOutcome: 'completed' | 'partial' | 'failed' }
  | { type: 'select'; selection: Selection | null }
  | { type: 'toggle-disposition'; disposition: Disposition }
  | { type: 'toggle-severity'; severity: Severity }
  | { type: 'clear-filters' }
  | { type: 'tab'; tab: Tab }
  | { type: 'inspector'; open: boolean }
  | { type: 'graph-view'; view: 'map' | 'list' };

export const initialState: WorkspaceState = {
  source: 'cvs-demo-2841',
  run: { seq: 0, phase: 'idle', played: 0, eventCount: 0 },
  history: [],
  selection: null,
  dispositions: [],
  severities: [],
  tab: 'graph',
  inspectorOpen: true,
  graphView: 'map',
};

function toggle<T>(list: readonly T[], item: T): T[] {
  return list.includes(item) ? list.filter((x) => x !== item) : [...list, item];
}

function finish(state: WorkspaceState, outcome: HistoryEntry['outcome']): WorkspaceState {
  return {
    ...state,
    run: { ...state.run, phase: 'done', played: state.run.eventCount },
    history: state.history.map((h) => (h.seq === state.run.seq ? { ...h, outcome } : h)),
  };
}

export function reducer(state: WorkspaceState, action: Action): WorkspaceState {
  switch (action.type) {
    case 'select-source':
      if (action.source === state.source) return state;
      return {
        ...state,
        history: state.history.map((h) => (h.outcome === 'running' ? { ...h, outcome: 'stopped' } : h)),
        source: action.source,
        run: { ...state.run, phase: 'idle', played: 0, eventCount: 0 },
        selection: null,
      };
    case 'analyze': {
      const seq = state.run.seq + 1;
      const next: WorkspaceState = {
        ...state,
        run: { seq, phase: 'running', played: 0, eventCount: action.eventCount },
        history: [{ seq, source: state.source, runId: action.runId, outcome: 'running' }, ...state.history],
        selection: null,
      };
      return action.eventCount === 0 ? finish(next, action.finalOutcome) : next;
    }
    case 'tick': {
      if (action.seq !== state.run.seq || state.run.phase !== 'running') return state;
      const played = state.run.played + 1;
      if (played >= state.run.eventCount) return finish(state, action.finalOutcome);
      return { ...state, run: { ...state.run, played } };
    }
    case 'skip':
      return state.run.phase === 'running' ? finish(state, action.finalOutcome) : state;
    case 'select':
      return { ...state, selection: action.selection, inspectorOpen: action.selection ? true : state.inspectorOpen };
    case 'toggle-disposition':
      return { ...state, dispositions: toggle(state.dispositions, action.disposition) };
    case 'toggle-severity':
      return { ...state, severities: toggle(state.severities, action.severity) };
    case 'clear-filters':
      return { ...state, dispositions: [], severities: [] };
    case 'tab':
      return { ...state, tab: action.tab };
    case 'inspector':
      return { ...state, inspectorOpen: action.open };
    case 'graph-view':
      return { ...state, graphView: action.view };
  }
}
