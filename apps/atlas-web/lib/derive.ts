/**
 * Everything the workspace displays is derived here from the validated
 * report — no count, disposition or path role is stored separately.
 */
import type {
  BehaviorRow,
  Disposition,
  Finding,
  GraphNode,
  InvestigationReport,
  Severity,
} from '@atlas/analysis-contracts';

/** Most to least urgent. A node takes the first disposition among the findings that list it. */
export const DISPOSITION_ORDER: readonly Disposition[] = [
  'change_required',
  'potential_change',
  'unknown',
  'verify_only',
  'unaffected',
];

export const DISPOSITION_META: Record<Disposition, { label: string; glyph: string }> = {
  change_required: { label: 'Change required', glyph: '■' },
  potential_change: { label: 'Potential change', glyph: '◆' },
  unknown: { label: 'Unknown', glyph: '?' },
  verify_only: { label: 'Verify only', glyph: '✓' },
  unaffected: { label: 'Unaffected', glyph: '○' },
};

export const SEVERITY_ORDER: readonly Severity[] = ['high', 'medium', 'low', 'info'];

export function nodeDispositions(report: InvestigationReport): Map<string, Disposition> {
  const result = new Map<string, Disposition>();
  for (const node of report.nodes) result.set(node.id, 'unaffected');
  for (const finding of report.findings) {
    for (const nodeId of finding.nodeIds) {
      const current = result.get(nodeId) ?? 'unaffected';
      if (DISPOSITION_ORDER.indexOf(finding.disposition) < DISPOSITION_ORDER.indexOf(current)) {
        result.set(nodeId, finding.disposition);
      }
    }
  }
  return result;
}

export type LayerId = 'frontend' | 'gateway' | 'identity' | 'domain' | 'contracts' | 'qa';

/** Graph groups from spec §6.4, left to right. */
export const LAYERS: readonly { id: LayerId; label: string }[] = [
  { id: 'frontend', label: 'Frontend' },
  { id: 'gateway', label: 'Gateway / API' },
  { id: 'identity', label: 'Identity' },
  { id: 'domain', label: 'Domain services' },
  { id: 'contracts', label: 'Shared contracts' },
  { id: 'qa', label: 'QA / Evidence' },
];

const DOMAIN_LAYER: Record<string, LayerId> = {
  'portal-web': 'frontend',
  'api-gateway': 'gateway',
  'identity-access': 'identity',
  'shared-contracts': 'contracts',
};

/** Tests always sit in QA/Evidence; unknown domains fall back to Domain services. */
export function layerOf(node: Pick<GraphNode, 'kind' | 'domain'>): LayerId {
  if (node.kind === 'test') return 'qa';
  return DOMAIN_LAYER[node.domain] ?? 'domain';
}

export interface PathRoles {
  /** Nodes that start an impact path (seeded from the change request). */
  seeds: Set<string>;
  /** Smallest hop index at which each edge appears on any path (0 = direct). */
  edgeHop: Map<string, number>;
  /** Smallest position at which each node appears on any path (0 = seed, 1 = direct). */
  nodeDepth: Map<string, number>;
}

export function pathRoles(findings: readonly Finding[]): PathRoles {
  const seeds = new Set<string>();
  const edgeHop = new Map<string, number>();
  const nodeDepth = new Map<string, number>();
  const keepMin = (map: Map<string, number>, key: string, value: number) => {
    const current = map.get(key);
    if (current === undefined || value < current) map.set(key, value);
  };
  for (const finding of findings) {
    for (const path of finding.paths) {
      const [seed] = path.nodeIds;
      if (seed !== undefined) seeds.add(seed);
      path.nodeIds.forEach((id, i) => keepMin(nodeDepth, id, i));
      path.edgeIds.forEach((id, i) => keepMin(edgeHop, id, i));
    }
  }
  return { seeds, edgeHop, nodeDepth };
}

export type EdgeRole = 'direct' | 'transitive' | 'dependency';

export function edgeRole(roles: PathRoles, edgeId: string): EdgeRole {
  const hop = roles.edgeHop.get(edgeId);
  if (hop === undefined) return 'dependency';
  return hop === 0 ? 'direct' : 'transitive';
}

export interface Filters {
  /** Empty means every disposition is shown. */
  dispositions: ReadonlySet<Disposition>;
  /** Empty means every severity is shown. Applies to findings only. */
  severities: ReadonlySet<Severity>;
}

export const NO_FILTERS: Filters = { dispositions: new Set(), severities: new Set() };

export function filterFindings(findings: readonly Finding[], filters: Filters): Finding[] {
  return findings.filter(
    (f) =>
      (filters.dispositions.size === 0 || filters.dispositions.has(f.disposition)) &&
      (filters.severities.size === 0 || filters.severities.has(f.severity)),
  );
}

export function filterNodes(
  nodes: readonly GraphNode[],
  dispositions: ReadonlyMap<string, Disposition>,
  filters: Filters,
): GraphNode[] {
  if (filters.dispositions.size === 0) return [...nodes];
  return nodes.filter((n) => filters.dispositions.has(dispositions.get(n.id) ?? 'unaffected'));
}

function countBy<T, K extends string>(items: readonly T[], key: (item: T) => K, keys: readonly K[]) {
  const counts = Object.fromEntries(keys.map((k) => [k, 0])) as Record<K, number>;
  for (const item of items) counts[key(item)] += 1;
  return counts;
}

export interface Summary {
  nodes: number;
  findings: number;
  nodesByDisposition: Record<Disposition, number>;
  findingsByDisposition: Record<Disposition, number>;
  findingsBySeverity: Record<Severity, number>;
  /** Proposed or to-update tests (status missing / needs_update). */
  testGaps: number;
  /** Distinct data domains of nodes that need or may need a change. */
  changedDomains: number;
}

/** Counts for whatever subset is currently visible; pass the filtered entities. */
export function summarize(
  report: InvestigationReport,
  nodes: readonly GraphNode[],
  findings: readonly Finding[],
  dispositions: ReadonlyMap<string, Disposition>,
): Summary {
  const dispositionOf = (n: GraphNode) => dispositions.get(n.id) ?? 'unaffected';
  const changing = nodes.filter((n) => ['change_required', 'potential_change'].includes(dispositionOf(n)));
  return {
    nodes: nodes.length,
    findings: findings.length,
    nodesByDisposition: countBy(nodes, dispositionOf, DISPOSITION_ORDER),
    findingsByDisposition: countBy(findings, (f) => f.disposition, DISPOSITION_ORDER),
    findingsBySeverity: countBy(findings, (f) => f.severity, SEVERITY_ORDER),
    testGaps: report.tests.filter((t) => t.status === 'missing' || t.status === 'needs_update').length,
    changedDomains: new Set(changing.map((n) => n.domain)).size,
  };
}

export type FindingBucket = 'change' | 'verify' | 'unknown';

export const BUCKETS: readonly { id: FindingBucket; label: string }[] = [
  { id: 'change', label: 'Needs code change' },
  { id: 'verify', label: 'Verify behavior' },
  { id: 'unknown', label: 'Unknown — investigate' },
];

export function findingBucket(disposition: Disposition): FindingBucket {
  if (disposition === 'change_required' || disposition === 'potential_change') return 'change';
  if (disposition === 'unknown') return 'unknown';
  return 'verify';
}

/**
 * Behavior text follows the fixture convention "<Outcome> — <reason>".
 * The contract has no structured outcome field yet, so "changed" compares outcomes only.
 */
export function outcomeOf(text: string): string {
  return (text.split(' — ')[0] ?? text).trim();
}

export function outcomeChanged(row: Pick<BehaviorRow, 'baseline' | 'proposed'>): boolean {
  return outcomeOf(row.baseline).toLowerCase() !== outcomeOf(row.proposed).toLowerCase();
}

/** Side-effect verification rows (audit, notification, reporting) use the `b-verify-` id prefix. */
export function isVerificationRow(row: Pick<BehaviorRow, 'id'>): boolean {
  return row.id.startsWith('b-verify-');
}

/** Plan steps in dependency order (stable: report order breaks ties). Assumes a validated, acyclic plan. */
export function orderPlan<T extends { id: string; dependsOn: string[] }>(steps: readonly T[]): T[] {
  const placed = new Set<string>();
  const ordered: T[] = [];
  const remaining = [...steps];
  while (remaining.length > 0) {
    const index = remaining.findIndex((s) => s.dependsOn.every((d) => placed.has(d) || !steps.some((x) => x.id === d)));
    const [next] = remaining.splice(index === -1 ? 0 : index, 1);
    if (!next) break;
    placed.add(next.id);
    ordered.push(next);
  }
  return ordered;
}

export interface Highlight {
  nodes: Set<string>;
  edges: Set<string>;
}

/**
 * What to emphasise for a selection. A finding lights its nodes and paths; a
 * node lights every path segment from a change entry up to that node.
 */
export function highlightFor(
  report: InvestigationReport,
  selection: { type: string; id: string } | null,
): Highlight | null {
  if (!selection) return null;
  const nodes = new Set<string>();
  const edges = new Set<string>();
  if (selection.type === 'finding') {
    const finding = report.findings.find((f) => f.id === selection.id);
    if (!finding) return null;
    finding.nodeIds.forEach((id) => nodes.add(id));
    for (const path of finding.paths) {
      path.nodeIds.forEach((id) => nodes.add(id));
      path.edgeIds.forEach((id) => edges.add(id));
    }
    return { nodes, edges };
  }
  if (selection.type === 'node') {
    nodes.add(selection.id);
    for (const finding of report.findings) {
      for (const path of finding.paths) {
        const at = path.nodeIds.indexOf(selection.id);
        if (at === -1) continue;
        path.nodeIds.slice(0, at + 1).forEach((id) => nodes.add(id));
        path.edgeIds.slice(0, at).forEach((id) => edges.add(id));
      }
    }
    return { nodes, edges };
  }
  if (selection.type === 'step') {
    const step = report.plan.find((s) => s.id === selection.id);
    for (const f of report.findings.filter((x) => step?.findingIds.includes(x.id))) f.nodeIds.forEach((id) => nodes.add(id));
    return { nodes, edges };
  }
  if (selection.type === 'evidence') {
    for (const n of report.nodes) if (n.evidenceIds.includes(selection.id)) nodes.add(n.id);
    return { nodes, edges };
  }
  return null;
}

/** Findings that touch a node, most urgent first. */
export function findingsForNode(report: InvestigationReport, nodeId: string): Finding[] {
  return report.findings
    .filter((f) => f.nodeIds.includes(nodeId))
    .sort((a, b) => DISPOSITION_ORDER.indexOf(a.disposition) - DISPOSITION_ORDER.indexOf(b.disposition));
}

/** Highest severity among the given findings, or undefined when there are none. */
export function overallRisk(findings: readonly Finding[]): Severity | undefined {
  return SEVERITY_ORDER.find((s) => findings.some((f) => f.severity === s));
}
