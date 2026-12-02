/**
 * Investigation report contract (ATLAS_IMPLEMENTATION_SPEC §8).
 *
 * These schemas only describe shape and enum values. Cross-entity rules
 * (unique ids, references, path continuity, plan acyclicity, provenance)
 * live in `integrity.ts`; use `validateReport` to apply both layers.
 */
import { z } from 'zod';

export const CERTAINTIES = ['confirmed', 'inferred', 'unknown'] as const;
export const DISPOSITIONS = [
  'change_required',
  'potential_change',
  'verify_only',
  'unaffected',
  'unknown',
] as const;
export const SEVERITIES = ['high', 'medium', 'low', 'info'] as const;
export const SOURCE_KINDS = ['static', 'declared', 'executed', 'agent_inference'] as const;
export const NODE_KINDS = [
  'feature',
  'module',
  'service',
  'contract',
  'rule',
  'test',
  'request',
] as const;
export const EDGE_PROVENANCES = ['static', 'declared', 'inferred'] as const;
/** Edge relations from §7.2. See `relations.ts` for their propagation direction. */
export const EDGE_RELATIONS = [
  'imports',
  'calls',
  'implements',
  'publishes',
  'consumes',
  'enforces',
  'covers',
  'uses_api',
] as const;
export const TEST_KINDS = ['unit', 'integration', 'contract', 'ui', 'negative'] as const;
export const TEST_STATUSES = ['existing', 'missing', 'needs_update', 'unknown'] as const;
export const TEST_EXECUTIONS = ['not_run', 'passed', 'failed'] as const;
export const RUN_EVENT_STATUSES = ['started', 'progress', 'completed', 'failed'] as const;
export const BASELINE_SOURCES = ['executed', 'documented', 'unknown'] as const;
export const PROPOSED_SOURCES = ['reference_policy', 'acceptance_criteria', 'unknown'] as const;
/** How the report was produced (§7.5). */
export const RUN_MODES = ['chiron-live', 'chiron-artifact', 'local', 'replay'] as const;
/** For a replay, how the replayed artifact was originally produced. */
export const ORIGINAL_MODES = ['chiron-live', 'chiron-artifact', 'local', 'synthetic-fixture'] as const;
export const REPORT_STATUSES = ['completed', 'partial', 'failed'] as const;

const id = z.string().min(1);
const idList = z.array(id);
const text = z.string();
const lineNumber = z.number().int().min(1);

export const evidenceSchema = z.strictObject({
  id,
  /** Relative to the allowlisted fixture root. */
  path: z.string().min(1),
  startLine: lineNumber,
  endLine: lineNumber,
  excerpt: text,
  sourceKind: z.enum(SOURCE_KINDS),
  revision: z.string().min(1),
});

export const graphNodeSchema = z.strictObject({
  id,
  label: text,
  kind: z.enum(NODE_KINDS),
  domain: text,
  evidenceIds: idList,
});

export const graphEdgeSchema = z.strictObject({
  id,
  source: id,
  target: id,
  relation: z.enum(EDGE_RELATIONS),
  provenance: z.enum(EDGE_PROVENANCES),
  evidenceIds: idList,
});

export const impactPathSchema = z.strictObject({
  nodeIds: idList.min(1),
  edgeIds: idList,
  explanation: text,
});

export const findingSchema = z.strictObject({
  id,
  title: text,
  summary: text,
  severity: z.enum(SEVERITIES),
  certainty: z.enum(CERTAINTIES),
  disposition: z.enum(DISPOSITIONS),
  nodeIds: idList,
  paths: z.array(impactPathSchema),
  evidenceIds: idList,
  recommendation: text,
});

export const acceptanceCriterionSchema = z.strictObject({
  id,
  text,
});

export const changeRequestSchema = z.strictObject({
  id,
  title: text,
  description: text,
  acceptanceCriteria: z.array(acceptanceCriterionSchema),
  revision: z.number().int().min(0),
});

export const investigationInputSchema = z.strictObject({
  runId: id,
  request: changeRequestSchema,
  repositoryRevision: z.string().min(1),
});

export const testRecommendationSchema = z.strictObject({
  id,
  title: text,
  kind: z.enum(TEST_KINDS),
  status: z.enum(TEST_STATUSES),
  execution: z.enum(TEST_EXECUTIONS),
  acceptanceCriteriaIds: idList,
  findingIds: idList,
  evidenceIds: idList,
  given: text,
  when: text,
  then: text,
});

export const planStepSchema = z.strictObject({
  id,
  title: text,
  description: text,
  dependsOn: idList,
  findingIds: idList,
  candidateFiles: z.array(z.string().min(1)),
  testIds: idList,
});

export const runEventSchema = z.strictObject({
  id,
  runId: id,
  sequence: z.number().int().min(0),
  stage: z.string().min(1),
  status: z.enum(RUN_EVENT_STATUSES),
  message: text,
  evidenceIds: idList.optional(),
  timestamp: z.iso.datetime({ offset: true }).optional(),
});

export const behaviorRowSchema = z.strictObject({
  id,
  scenario: text,
  baseline: text,
  baselineSource: z.enum(BASELINE_SOURCES),
  proposed: text,
  proposedSource: z.enum(PROPOSED_SOURCES),
  acceptanceCriteriaIds: idList,
  evidenceIds: idList,
});

export const investigationReportSchema = z.strictObject({
  schemaVersion: z.literal(1),
  runId: id,
  input: investigationInputSchema,
  mode: z.enum(RUN_MODES),
  originalMode: z.enum(ORIGINAL_MODES).optional(),
  status: z.enum(REPORT_STATUSES),
  nodes: z.array(graphNodeSchema),
  edges: z.array(graphEdgeSchema),
  evidence: z.array(evidenceSchema),
  findings: z.array(findingSchema),
  tests: z.array(testRecommendationSchema),
  behavior: z.array(behaviorRowSchema),
  plan: z.array(planStepSchema),
  events: z.array(runEventSchema),
  assumptions: z.array(text),
  limitations: z.array(text),
  validationWarnings: z.array(text),
});

export type Certainty = (typeof CERTAINTIES)[number];
export type Disposition = (typeof DISPOSITIONS)[number];
export type Severity = (typeof SEVERITIES)[number];
export type SourceKind = (typeof SOURCE_KINDS)[number];
export type NodeKind = (typeof NODE_KINDS)[number];
export type EdgeRelation = (typeof EDGE_RELATIONS)[number];
export type RunMode = (typeof RUN_MODES)[number];
export type OriginalMode = (typeof ORIGINAL_MODES)[number];
export type ReportStatus = (typeof REPORT_STATUSES)[number];

export type Evidence = z.infer<typeof evidenceSchema>;
export type GraphNode = z.infer<typeof graphNodeSchema>;
export type GraphEdge = z.infer<typeof graphEdgeSchema>;
export type ImpactPath = z.infer<typeof impactPathSchema>;
export type Finding = z.infer<typeof findingSchema>;
export type AcceptanceCriterion = z.infer<typeof acceptanceCriterionSchema>;
export type ChangeRequest = z.infer<typeof changeRequestSchema>;
export type InvestigationInput = z.infer<typeof investigationInputSchema>;
export type TestRecommendation = z.infer<typeof testRecommendationSchema>;
export type PlanStep = z.infer<typeof planStepSchema>;
export type RunEvent = z.infer<typeof runEventSchema>;
export type BehaviorRow = z.infer<typeof behaviorRowSchema>;
export type InvestigationReport = z.infer<typeof investigationReportSchema>;
