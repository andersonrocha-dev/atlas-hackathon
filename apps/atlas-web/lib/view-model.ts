import type {
  Disposition,
  Finding,
  GraphEdge,
  GraphNode,
  InvestigationReport,
  RunEvent,
} from '@atlas/analysis-contracts';
import {
  filterFindings,
  filterNodes,
  highlightFor,
  nodeDispositions,
  pathRoles,
  summarize,
  type Filters,
  type Highlight,
  type PathRoles,
  type Summary,
} from './derive';
import type { LoadedReport } from './load';
import { EMPTY_FRAME, fullFrame, sortedEvents, type RevealFrame } from './replay';
import type { WorkspaceState } from './workspace-state';

export type WorkspaceStatus = 'idle' | 'running' | 'completed' | 'partial' | 'failed' | 'invalid';

export interface ViewModel {
  loaded: LoadedReport;
  report: InvestigationReport | null;
  status: WorkspaceStatus;
  events: RunEvent[];
  playedEvents: RunEvent[];
  frame: RevealFrame;
  /** Dispositions derived from the findings revealed so far. */
  dispositions: Map<string, Disposition>;
  roles: PathRoles;
  revealedFindings: Finding[];
  visibleNodes: GraphNode[];
  visibleEdges: GraphEdge[];
  visibleFindings: Finding[];
  summary: Summary | null;
  highlight: Highlight | null;
  filters: Filters;
}

/** Final outcome a replay of this report ends in — taken from the report, never assumed. */
export function finalOutcome(loaded: LoadedReport): 'completed' | 'partial' | 'failed' {
  return loaded.kind === 'invalid' ? 'failed' : loaded.kind;
}

export function buildViewModel(loaded: LoadedReport, state: WorkspaceState, frames: readonly RevealFrame[]): ViewModel {
  const filters: Filters = { dispositions: new Set(state.dispositions), severities: new Set(state.severities) };
  if (loaded.kind === 'invalid') {
    return {
      loaded,
      report: null,
      status: 'invalid',
      events: [],
      playedEvents: [],
      frame: EMPTY_FRAME,
      dispositions: new Map(),
      roles: pathRoles([]),
      revealedFindings: [],
      visibleNodes: [],
      visibleEdges: [],
      visibleFindings: [],
      summary: null,
      highlight: null,
      filters,
    };
  }
  const report = loaded.report;
  const events = sortedEvents(report);
  const { phase, played } = state.run;

  let frame: RevealFrame = EMPTY_FRAME;
  if (phase === 'running') frame = frames[played - 1] ?? EMPTY_FRAME;
  if (phase === 'done') frame = report.status === 'failed' ? (frames.at(-1) ?? EMPTY_FRAME) : fullFrame(report);

  const revealedFindings = report.findings.filter((f) => frame.findings.has(f.id));
  const dispositions = nodeDispositions({ ...report, findings: revealedFindings });
  const revealedNodes = report.nodes.filter((n) => frame.nodes.has(n.id));
  const visibleNodes = filterNodes(revealedNodes, dispositions, filters);
  const visibleIds = new Set(visibleNodes.map((n) => n.id));
  const visibleEdges = report.edges.filter(
    (e) => frame.edges.has(e.id) && visibleIds.has(e.source) && visibleIds.has(e.target),
  );
  const visibleFindings = filterFindings(revealedFindings, filters);

  const status: WorkspaceStatus = phase === 'idle' ? 'idle' : phase === 'running' ? 'running' : report.status;
  return {
    loaded,
    report,
    status,
    events,
    playedEvents: phase === 'done' ? events : events.slice(0, played),
    frame,
    dispositions,
    roles: pathRoles(revealedFindings),
    revealedFindings,
    visibleNodes,
    visibleEdges,
    visibleFindings,
    summary: phase === 'idle' ? null : summarize(report, visibleNodes, visibleFindings, dispositions),
    highlight: highlightFor(report, state.selection),
    filters,
  };
}
