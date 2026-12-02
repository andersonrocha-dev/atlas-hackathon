/**
 * Cross-entity rules from ATLAS_IMPLEMENTATION_SPEC §8.1, applied to a report
 * that already matches the schema. Pure: no file system access, so checking
 * excerpts against the stored revision is left to the analysis layer.
 */
import { allowsTraversal } from './relations';
import type { EntityType, ValidationIssue } from './issues';
import type { GraphEdge, ImpactPath, InvestigationReport, PlanStep } from './schemas';

type Issues = ValidationIssue[];

export function checkReportIntegrity(report: InvestigationReport): ValidationIssue[] {
  const issues: Issues = [];
  const reportId = report.runId;

  checkUniqueIds(report, issues);

  const nodeIds = new Set(report.nodes.map((n) => n.id));
  const evidenceIds = new Set(report.evidence.map((e) => e.id));
  const findingIds = new Set(report.findings.map((f) => f.id));
  const testIds = new Set(report.tests.map((t) => t.id));
  const planIds = new Set(report.plan.map((s) => s.id));
  const criterionIds = new Set(report.input.request.acceptanceCriteria.map((c) => c.id));
  const edgesById = new Map(report.edges.map((e) => [e.id, e]));
  const edgeIds = new Set(edgesById.keys());

  const refs = (
    entityType: EntityType,
    entityId: string,
    field: string,
    ids: readonly string[] | undefined,
    known: ReadonlySet<string>,
    targetType: string,
  ) => {
    ids?.forEach((ref, i) => {
      if (!known.has(ref)) {
        issues.push({
          rule: 'unknown-reference',
          entityType,
          entityId,
          field: `${field}[${i}]`,
          message: `references ${targetType} "${ref}", which does not exist in the report`,
        });
      }
    });
  };

  // Report-level provenance.
  if (report.input.runId !== report.runId) {
    issues.push({
      rule: 'unknown-reference',
      entityType: 'report',
      entityId: reportId,
      field: 'input.runId',
      message: `input.runId "${report.input.runId}" does not match report runId "${report.runId}"`,
    });
  }
  if (report.mode === 'replay' && report.originalMode === undefined) {
    issues.push({
      rule: 'mode-provenance',
      entityType: 'report',
      entityId: reportId,
      field: 'originalMode',
      message: 'a replay must declare originalMode so its provenance stays visible',
    });
  }
  if (report.mode !== 'replay' && report.originalMode !== undefined) {
    issues.push({
      rule: 'mode-provenance',
      entityType: 'report',
      entityId: reportId,
      field: 'originalMode',
      message: `originalMode "${report.originalMode}" is only allowed when mode is "replay" (mode is "${report.mode}")`,
    });
  }

  for (const ev of report.evidence) {
    if (ev.startLine > ev.endLine) {
      issues.push({
        rule: 'invalid-line-range',
        entityType: 'evidence',
        entityId: ev.id,
        field: 'startLine',
        message: `startLine ${ev.startLine} is greater than endLine ${ev.endLine}`,
      });
    }
    const pathProblem = checkRelativePath(ev.path);
    if (pathProblem) {
      issues.push({
        rule: 'invalid-evidence-path',
        entityType: 'evidence',
        entityId: ev.id,
        field: 'path',
        message: `path "${ev.path}" ${pathProblem}`,
      });
    }
  }

  for (const node of report.nodes) {
    refs('node', node.id, 'evidenceIds', node.evidenceIds, evidenceIds, 'evidence');
  }

  for (const edge of report.edges) {
    refs('edge', edge.id, 'source', [edge.source], nodeIds, 'node');
    refs('edge', edge.id, 'target', [edge.target], nodeIds, 'node');
    refs('edge', edge.id, 'evidenceIds', edge.evidenceIds, evidenceIds, 'evidence');
  }

  for (const finding of report.findings) {
    refs('finding', finding.id, 'nodeIds', finding.nodeIds, nodeIds, 'node');
    refs('finding', finding.id, 'evidenceIds', finding.evidenceIds, evidenceIds, 'evidence');
    finding.paths.forEach((path, i) => {
      const field = `paths[${i}]`;
      refs('finding', finding.id, `${field}.nodeIds`, path.nodeIds, nodeIds, 'node');
      refs('finding', finding.id, `${field}.edgeIds`, path.edgeIds, edgeIds, 'edge');
      checkPath(finding.id, field, path, edgesById, issues);
    });
    if (finding.certainty === 'confirmed' && finding.evidenceIds.length === 0) {
      issues.push({
        rule: 'confirmed-without-evidence',
        entityType: 'finding',
        entityId: finding.id,
        field: 'evidenceIds',
        message: 'a confirmed finding must cite at least one evidence item',
      });
    }
  }

  for (const test of report.tests) {
    refs('test', test.id, 'acceptanceCriteriaIds', test.acceptanceCriteriaIds, criterionIds, 'acceptance criterion');
    refs('test', test.id, 'findingIds', test.findingIds, findingIds, 'finding');
    refs('test', test.id, 'evidenceIds', test.evidenceIds, evidenceIds, 'evidence');
  }

  for (const row of report.behavior) {
    refs('behavior', row.id, 'acceptanceCriteriaIds', row.acceptanceCriteriaIds, criterionIds, 'acceptance criterion');
    refs('behavior', row.id, 'evidenceIds', row.evidenceIds, evidenceIds, 'evidence');
  }

  for (const step of report.plan) {
    refs('planStep', step.id, 'dependsOn', step.dependsOn, planIds, 'plan step');
    refs('planStep', step.id, 'findingIds', step.findingIds, findingIds, 'finding');
    refs('planStep', step.id, 'testIds', step.testIds, testIds, 'test');
  }
  checkPlanAcyclic(report.plan, planIds, issues);

  const sequences = new Map<number, string>();
  for (const event of report.events) {
    if (event.runId !== report.runId) {
      issues.push({
        rule: 'unknown-reference',
        entityType: 'event',
        entityId: event.id,
        field: 'runId',
        message: `belongs to run "${event.runId}", not to report run "${report.runId}"`,
      });
    }
    refs('event', event.id, 'evidenceIds', event.evidenceIds, evidenceIds, 'evidence');
    const previous = sequences.get(event.sequence);
    if (previous !== undefined) {
      issues.push({
        rule: 'duplicate-event-sequence',
        entityType: 'event',
        entityId: event.id,
        field: 'sequence',
        message: `sequence ${event.sequence} is already used by event "${previous}"`,
      });
    } else {
      sequences.set(event.sequence, event.id);
    }
  }

  return issues;
}

/** Ids are unique across every entity collection, so one id always selects one thing. */
function checkUniqueIds(report: InvestigationReport, issues: Issues): void {
  const seen = new Map<string, EntityType>();
  const visit = (entityType: EntityType, items: readonly { id: string }[]) => {
    for (const { id } of items) {
      const firstType = seen.get(id);
      if (firstType === undefined) {
        seen.set(id, entityType);
      } else {
        issues.push({
          rule: 'duplicate-id',
          entityType,
          entityId: id,
          field: 'id',
          message: `id "${id}" is already used by a ${firstType}; ids must be unique across the report`,
        });
      }
    }
  };
  visit('acceptanceCriterion', report.input.request.acceptanceCriteria);
  visit('node', report.nodes);
  visit('edge', report.edges);
  visit('evidence', report.evidence);
  visit('finding', report.findings);
  visit('test', report.tests);
  visit('behavior', report.behavior);
  visit('planStep', report.plan);
  visit('event', report.events);
}

function checkRelativePath(path: string): string | undefined {
  if (path.startsWith('/') || /^[A-Za-z]:/.test(path) || path.includes('\\')) {
    return 'must be a relative POSIX path inside the fixture root';
  }
  const segments = path.split('/');
  if (segments.some((s) => s === '..' || s === '.' || s === '')) {
    return 'must be normalized (no "..", "." or empty segments)';
  }
  return undefined;
}

/** Each edge must join its neighbouring nodes, walked in the direction its relation propagates impact. */
function checkPath(
  findingId: string,
  field: string,
  path: ImpactPath,
  edgesById: ReadonlyMap<string, GraphEdge>,
  issues: Issues,
): void {
  if (path.nodeIds.length !== path.edgeIds.length + 1) {
    issues.push({
      rule: 'path-discontinuity',
      entityType: 'finding',
      entityId: findingId,
      field,
      message: `a path with ${path.nodeIds.length} nodes needs ${path.nodeIds.length - 1} edges, found ${path.edgeIds.length}`,
    });
    return;
  }
  path.edgeIds.forEach((edgeId, i) => {
    const edge = edgesById.get(edgeId);
    const from = path.nodeIds[i];
    const to = path.nodeIds[i + 1];
    if (!edge || from === undefined || to === undefined) return; // missing edge already reported
    const joins =
      (edge.source === from && edge.target === to) || (edge.source === to && edge.target === from);
    if (!joins) {
      issues.push({
        rule: 'path-discontinuity',
        entityType: 'finding',
        entityId: findingId,
        field: `${field}.edgeIds[${i}]`,
        message: `edge "${edgeId}" (${edge.source} → ${edge.target}) does not connect "${from}" and "${to}"`,
      });
    } else if (!allowsTraversal(edge.relation, edge, from, to)) {
      issues.push({
        rule: 'path-orientation',
        entityType: 'finding',
        entityId: findingId,
        field: `${field}.edgeIds[${i}]`,
        message: `edge "${edgeId}" (${edge.source} -${edge.relation}→ ${edge.target}) cannot propagate impact from "${from}" to "${to}"`,
      });
    }
  });
}

function checkPlanAcyclic(plan: readonly PlanStep[], planIds: ReadonlySet<string>, issues: Issues): void {
  const deps = new Map(plan.map((s) => [s.id, s.dependsOn.filter((d) => planIds.has(d))]));
  const state = new Map<string, 'visiting' | 'done'>();
  const stack: string[] = [];
  const reported = new Set<string>();

  const visit = (id: string): void => {
    state.set(id, 'visiting');
    stack.push(id);
    for (const dep of deps.get(id) ?? []) {
      const depState = state.get(dep);
      if (depState === 'visiting') {
        const cycle = [...stack.slice(stack.indexOf(dep)), dep];
        const key = [...new Set(cycle)].sort().join('|');
        if (!reported.has(key)) {
          reported.add(key);
          issues.push({
            rule: 'plan-cycle',
            entityType: 'planStep',
            entityId: dep,
            field: 'dependsOn',
            message: `plan dependencies form a cycle: ${cycle.join(' → ')}`,
          });
        }
      } else if (depState === undefined) {
        visit(dep);
      }
    }
    stack.pop();
    state.set(id, 'done');
  };

  for (const step of plan) {
    if (!state.has(step.id)) visit(step.id);
  }
}
