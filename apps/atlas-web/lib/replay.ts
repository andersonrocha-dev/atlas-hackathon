import type { InvestigationReport, RunEvent } from '@atlas/analysis-contracts';

/** What has been revealed once the replay reaches a given event. Cumulative. */
export interface RevealFrame {
  evidence: ReadonlySet<string>;
  nodes: ReadonlySet<string>;
  edges: ReadonlySet<string>;
  findings: ReadonlySet<string>;
}

export function sortedEvents(report: InvestigationReport): RunEvent[] {
  return [...report.events].sort((a, b) => a.sequence - b.sequence);
}

/** Reveal sets derived purely from the report: one per event, then a final full frame. */
export function revealFrom(report: InvestigationReport, evidence: ReadonlySet<string>): RevealFrame {
  const nodes = new Set(report.nodes.filter((n) => n.evidenceIds.some((e) => evidence.has(e))).map((n) => n.id));
  const edges = new Set(report.edges.filter((e) => nodes.has(e.source) && nodes.has(e.target)).map((e) => e.id));
  const findings = new Set(
    report.findings
      .filter((f) => f.evidenceIds.length > 0 && f.evidenceIds.every((e) => evidence.has(e)))
      .map((f) => f.id),
  );
  return { evidence, nodes, edges, findings };
}

export function fullFrame(report: InvestigationReport): RevealFrame {
  return {
    evidence: new Set(report.evidence.map((e) => e.id)),
    nodes: new Set(report.nodes.map((n) => n.id)),
    edges: new Set(report.edges.map((e) => e.id)),
    findings: new Set(report.findings.map((f) => f.id)),
  };
}

/**
 * Frame `i` is what is known after event `i` (in sequence order). A node
 * appears with its first evidence, an edge with both endpoints, a finding
 * with all of its evidence.
 */
export function buildReplayFrames(report: InvestigationReport): RevealFrame[] {
  const seen = new Set<string>();
  return sortedEvents(report).map((event) => {
    for (const id of event.evidenceIds ?? []) seen.add(id);
    return revealFrom(report, new Set(seen));
  });
}

export const EMPTY_FRAME: RevealFrame = {
  evidence: new Set(),
  nodes: new Set(),
  edges: new Set(),
  findings: new Set(),
};
