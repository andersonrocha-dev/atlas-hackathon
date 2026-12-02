/**
 * The four scaffold Work Orders, requirement by requirement.
 *
 * Text is quoted from each Work Order's own markdown export; evidence is what
 * this repository can be asked to prove. Keep the two apart: editing the text to
 * match the code would defeat the audit.
 */
import {
  BASELINE_DELIVERY,
  command,
  contains,
  file,
  note,
  test,
  type WorkOrderAudit,
} from './types';

const workspace = command('pnpm test');

export const WORK_ORDERS: WorkOrderAudit[] = [
  {
    id: '1e032e0e',
    shortId: 'WO-1E032E',
    title: 'Set up the Atlas workspace and the shared investigation report contract',
    requirements: [
      {
        id: 'R1',
        text: 'A single workspace exists with the folder layout of spec §4.2 (adapted where pragmatic), one install command and one command each for dev, test, typecheck and lint',
        evidence: [
          file('pnpm-workspace.yaml'),
          contains('package.json', '"dev":'),
          contains('package.json', '"test":'),
          contains('package.json', '"typecheck":'),
          contains('package.json', '"lint":'),
          contains('docs/implementation-decisions.md', '## Layout (deviations from spec §4.2)'),
        ],
      },
      {
        id: 'R2',
        text: 'The investigation report contract and all its parts from spec §8 are defined once, with runtime validation, and importable by every other package and app',
        evidence: [
          file('packages/analysis-contracts/src/schemas.ts'),
          file('packages/analysis-contracts/src/validate.ts'),
          contains('packages/analysis-contracts/src/index.ts', 'export'),
          contains('apps/atlas-web/package.json', '"@atlas/analysis-contracts": "workspace:*"'),
        ],
      },
      {
        id: 'R3',
        text: 'Validation enforces spec §8.1: unique IDs, referential integrity, valid enum values, valid line ranges, acyclic plan dependencies and edge/path continuity',
        evidence: [
          contains('packages/analysis-contracts/src/integrity.ts', 'duplicate-id'),
          contains('packages/analysis-contracts/src/integrity.ts', 'unknown-reference'),
          contains('packages/analysis-contracts/src/integrity.ts', 'plan-cycle'),
          contains('packages/analysis-contracts/src/integrity.ts', 'invalid-line-range'),
          contains('packages/analysis-contracts/src/integrity.ts', 'path-discontinuity'),
          test('validateReport — every invalid fixture is rejected for its stated reason'),
        ],
      },
      {
        id: 'R4',
        text: 'Validation errors are actionable: each names the offending entity id and the rule broken',
        evidence: [
          contains('packages/analysis-contracts/src/issues.ts', 'entityId'),
          test('names the finding and the missing node id'),
          test('labels a schema issue inside a collection with the entity id'),
        ],
      },
      {
        id: 'R5',
        text: "Run modes are limited to chiron-live, chiron-artifact, local and replay, with originalMode able to express synthetic-fixture, so a mocked report can never pass as live",
        evidence: [
          contains('packages/analysis-contracts/src/integrity.ts', 'mode-provenance'),
          contains('packages/analysis-contracts/src/schemas.ts', 'synthetic-fixture'),
          test('rejects an unsupported mode value'),
        ],
      },
      {
        id: 'R6',
        text: 'A minimal valid report and several deliberately invalid ones ship as test fixtures for the contract',
        evidence: [
          file('packages/analysis-contracts/fixtures/valid/minimal-report.json'),
          file('packages/analysis-contracts/fixtures/valid/failed-empty-report.json'),
          file('packages/analysis-contracts/fixtures/invalid.ts'),
          test('validateReport — every invalid fixture is rejected for its stated reason'),
        ],
      },
      {
        id: 'R7',
        text: 'A README section explains how to install, run and test the workspace',
        evidence: [contains('README.md', '## Getting started'), contains('README.md', 'pnpm install')],
      },
      {
        id: 'R8',
        text: 'docs/implementation-decisions.md exists and records the stack choices and any deviation from the spec proposed layout',
        evidence: [
          contains('docs/implementation-decisions.md', '## Stack (spec §4.2)'),
          contains('docs/implementation-decisions.md', '## Layout (deviations from spec §4.2)'),
        ],
      },
    ],
    acceptanceCriteria: [
      {
        id: 'AC1',
        text: 'From a fresh clone, the documented install command followed by test, typecheck and lint all succeed',
        evidence: [workspace, command('pnpm typecheck'), command('pnpm lint')],
      },
      { id: 'AC2', text: 'A minimal valid report passes validation', evidence: [test('accepts the minimal valid report')] },
      {
        id: 'AC3',
        text: 'A report whose finding references a non-existent node id is rejected with an error naming that finding and the missing node id',
        evidence: [test('names the finding and the missing node id')],
      },
      { id: 'AC4', text: 'A report with duplicate ids is rejected naming the duplicated id', evidence: [test('names the duplicated id')] },
      { id: 'AC5', text: 'A report with a plan step cycle is rejected', evidence: [test('rejects a plan step cycle')] },
      { id: 'AC6', text: 'A report with startLine greater than endLine is rejected', evidence: [test('rejects startLine greater than endLine')] },
      { id: 'AC7', text: 'A report with an unsupported mode value is rejected', evidence: [test('rejects an unsupported mode value')] },
      {
        id: 'AC8',
        text: "An empty report with status 'failed' validates, so the UI can render a failure state",
        evidence: [test('accepts an empty failed report so the UI can render a failure state')],
      },
    ],
  },

  {
    id: 'b261c620',
    shortId: 'WO-B261C6',
    title: 'Write the fictional business rules, change tickets and synthetic dataset',
    requirements: [
      {
        id: 'R1',
        text: 'business-rules.md documents BR-01 to BR-08 with stable IDs, each with a plain statement, the actor roles it applies to and which domain enforces it',
        evidence: [
          contains('demo-target/docs/business-rules.md', '## BR-01'),
          contains('demo-target/docs/business-rules.md', '## BR-08'),
          contains('demo-target/docs/business-rules.md', '**Statement:**'),
          contains('demo-target/docs/business-rules.md', '**Applies to:**'),
          contains('demo-target/docs/business-rules.md', '**Enforced by:**'),
          test('documents exactly BR-01..BR-08, matching the demo-target manifest'),
        ],
      },
      {
        id: 'R2',
        text: 'Any rule the baseline intentionally violates is marked as a known seeded defect, not left as an accidental inconsistency',
        evidence: [contains('demo-target/docs/business-rules.md', '## Known seeded defects and gaps')],
      },
      {
        id: 'R3',
        text: 'architecture.md, api-contracts.md, operational-workflows.md and known-limitations.md describe the portal consistently with the domains in spec §4.1',
        evidence: [
          file('demo-target/docs/architecture.md'),
          file('demo-target/docs/api-contracts.md'),
          file('demo-target/docs/operational-workflows.md'),
          file('demo-target/docs/known-limitations.md'),
          command('pnpm check:ids'),
        ],
      },
      {
        id: 'R4',
        text: 'CVS-DEMO-2841 is written as a ticket with title, current behavior, proposed behavior and all nine acceptance criteria, each with a stable ID',
        evidence: [
          file('packages/demo-fixtures/tickets/CVS-DEMO-2841.json'),
          contains('packages/demo-fixtures/tickets/CVS-DEMO-2841.json', '"currentBehavior"'),
          contains('packages/demo-fixtures/tickets/CVS-DEMO-2841.json', '"proposedBehavior"'),
          test('CVS-DEMO-2841 has the nine spec ACs, including cross-region-denied and fail-closed'),
        ],
      },
      {
        id: 'R5',
        text: 'CVS-DEMO-2902 is written as a narrow ticket with its acceptance criteria',
        evidence: [file('packages/demo-fixtures/tickets/CVS-DEMO-2902.json'), test('has the three demo tickets')],
      },
      {
        id: 'R6',
        text: 'CVS-DEMO-3017 is written as an optional ticket, clearly marked as not in P0',
        evidence: [
          contains('packages/demo-fixtures/tickets/CVS-DEMO-3017.json', '"notInP0": true'),
          test('CVS-DEMO-3017 is marked optional and not in P0'),
        ],
      },
      {
        id: 'R7',
        text: 'A deterministic synthetic dataset covers both regions, four pharmacies, every user role including the unrelated-region user, requests in all three states, and historical audit, notification and reporting records',
        evidence: [
          file('packages/demo-fixtures/data/dataset.json'),
          test('covers both regions and all four pharmacies'),
          test('covers every role and an unrelated-region user for each region'),
          test('has current requests in DRAFT, SUBMITTED and APPROVED'),
          test('has history: audit events, notifications and reporting aggregates'),
        ],
      },
      {
        id: 'R8',
        text: 'Every dataset entry and document is labeled synthetic, and timestamps or volumes are marked as synthetic',
        evidence: [
          test('flags every dataset entry as synthetic, including timestamps'),
          contains('packages/demo-fixtures/data/dataset.json', '"syntheticTimestamps": true'),
        ],
      },
      {
        id: 'R9',
        text: "Tickets and dataset are machine-readable and conform to the shared report contract's change request shape where one applies",
        evidence: [contains('packages/demo-fixtures/test/tickets.test.ts', 'changeRequestSchema.safeParse'), command('pnpm check:ids')],
      },
      {
        id: 'R10',
        text: 'A baseline-versus-proposed scenario table for CVS-DEMO-2841 lists actor role, home pharmacy, target pharmacy, region relation, request state, current result, expected new result and the rule or criterion behind it',
        evidence: [
          contains('packages/demo-fixtures/scenarios/cvs-demo-2841.json', '"regionRelation"'),
          contains('packages/demo-fixtures/scenarios/cvs-demo-2841.json', '"currentResult"'),
          contains('packages/demo-fixtures/scenarios/cvs-demo-2841.json', '"expectedResult"'),
          test('references only existing rules, entities and region relations consistent with the dataset'),
        ],
      },
      {
        id: 'R11',
        text: "Work continues from the baseline pushed to the repository and is delivered to that repository, so this Work Order's progress and delivery are recorded on the board",
        evidence: [note('every artifact of this Work Order is inside the baseline commit')],
        knownVerdict: BASELINE_DELIVERY,
      },
    ],
    acceptanceCriteria: [
      {
        id: 'AC1',
        text: 'Every BR-0x ID referenced in any ticket or the scenario table exists in business-rules.md',
        evidence: [command('pnpm check:ids'), test('a ticket that references a non-existent BR id')],
      },
      {
        id: 'AC2',
        text: 'Every pharmacy, region and user ID referenced in tickets, scenario table or dataset exists in the dataset',
        evidence: [command('pnpm check:ids'), test('references only entities that exist in the dataset')],
      },
      {
        id: 'AC3',
        text: 'CVS-DEMO-2841 has nine acceptance criteria, including the cross-region-denied and unknown-pharmacy-fails-closed cases',
        evidence: [test('CVS-DEMO-2841 has the nine spec ACs, including cross-region-denied and fail-closed')],
      },
      {
        id: 'AC4',
        text: 'The scenario table has at least one row where the expected result changes and rows where it does not',
        evidence: [test('has rows that change and rows that do not'), test('marks the cross-region rows as denied both before and after')],
      },
      {
        id: 'AC5',
        text: 'Regenerating or reloading the dataset twice produces identical content',
        evidence: [test('builds identical content on every call'), test('matches the committed data/dataset.json snapshot')],
      },
      {
        id: 'AC6',
        text: 'A search of all produced files finds no real CVS names of people, real pharmacy identifiers, drug names or patient data',
        evidence: [command('pnpm check:hygiene'), test('%s passes the deny-list')],
      },
      {
        id: 'AC7',
        text: 'The delivery for this Work Order shows up as commits in the repository on top of the baseline commit',
        evidence: [note('no commit on top of 78398ff carries this Work Order\'s artifacts')],
        knownVerdict: BASELINE_DELIVERY,
      },
    ],
  },
  {
    id: '351d1db4',
    shortId: 'WO-351D1D',
    title: 'Seed the fictional Pharmacy Operations Portal baseline code and tests',
    requirements: [
      {
        id: 'R1',
        text: 'Each fictional domain from spec §4.1 that CVS-DEMO-2841 and CVS-DEMO-2902 touch exists as a small, realistic module, not empty placeholders',
        evidence: [
          file('demo-target/services/identity-access/permissions.ts'),
          file('demo-target/services/request-service/submitRequest.ts'),
          file('demo-target/services/pharmacy-directory/regionLookup.ts'),
          file('demo-target/services/audit-service/writeAuditEvent.ts'),
          file('demo-target/services/notification-service/routeNotification.ts'),
          file('demo-target/services/reporting-service/aggregateRequests.ts'),
          file('demo-target/apps/pharmacy-portal-demo/components/PharmacySelector.tsx'),
          file('demo-target/apps/pharmacy-api-demo/requestController.ts'),
        ],
      },
      {
        id: 'R2',
        text: 'Baseline submission policy permits own-pharmacy submissions and denies a regional admin submitting for another pharmacy, as currently specified',
        evidence: [
          contains('demo-target/services/identity-access/permissions.ts', 'return actor.homePharmacyId === targetPharmacyId;'),
          test('allows submission for the home pharmacy'),
          test('delegated rows are denied today, which is exactly what CVS-DEMO-2841 changes'),
        ],
      },
      {
        id: 'R3',
        text: 'The submission flow validates state, authorizes, updates status, writes audit and emits a RequestSubmitted event, in that order',
        evidence: [
          contains('demo-target/services/request-service/submitRequest.ts', '// 1. Validate state (BR-04).'),
          contains('demo-target/services/request-service/submitRequest.ts', '// 5. Emit RequestSubmitted (BR-05).'),
          test('submits an employee draft for the home pharmacy: status, audit, then event'),
        ],
      },
      {
        id: 'R4',
        text: 'The audit contract records actor and target pharmacy but no delegation attribute',
        evidence: [
          contains('demo-target/shared/contracts/audit.ts', 'targetPharmacyId: PharmacyId;'),
          contains('demo-target/shared/contracts/audit.ts', 'There is no attribute'),
        ],
      },
      {
        id: 'R5',
        text: 'Notification routing and reporting aggregation use the target pharmacy',
        evidence: [
          contains('demo-target/services/notification-service/routeNotification.ts', 'pharmacyInbox(event.targetPharmacyId)'),
          contains('demo-target/services/reporting-service/aggregateRequests.ts', 'counts.set(fact.targetPharmacyId'),
        ],
      },
      {
        id: 'R6',
        text: 'Code comments or annotations reference the BR-0x rule each module enforces',
        evidence: [contains('demo-target/services/identity-access/permissions.ts', '@rule BR-02'), command('pnpm check:ids')],
      },
      {
        id: 'R7',
        text: "The UI pharmacy selector limits submission targets to the home pharmacy; the request list has a local 'View details' action with an accessible-name test",
        evidence: [
          contains('demo-target/apps/pharmacy-portal-demo/components/PharmacySelector.tsx', 'pharmacy.id === actor.homePharmacyId'),
          test('exposes a "View details" action for each request'),
        ],
      },
      {
        id: 'R8',
        text: 'An existing test suite covers home-pharmacy and cross-pharmacy employee behavior, and deliberately has no regional delegated-submission tests',
        evidence: [
          test('allows submission for the home pharmacy'),
          test('denies submission for another pharmacy'),
          contains('demo-target/docs/business-rules.md', 'No test covers a regional administrator submitting for another pharmacy'),
        ],
      },
      {
        id: 'R9',
        text: 'Unknown pharmacy or region fails closed in the baseline policy',
        evidence: [
          test('denies submission for an unknown pharmacy (fails closed)'),
          test('denies a draft whose target pharmacy is unknown (fails closed)'),
        ],
      },
      {
        id: 'R10',
        text: 'An architecture manifest declares event producers and consumers, HTTP links, rule enforcement and test coverage links, and every entry points to a real file or symbol',
        evidence: [
          file('demo-target/atlas-manifest.json'),
          command('pnpm check:manifest'),
          test('declares event producer/consumers, HTTP links, rule enforcement and test coverage'),
        ],
      },
      {
        id: 'R11',
        text: 'The analyzed code is never modified by Atlas; it is the read-only baseline',
        evidence: [
          contains('scripts/check-demo-manifest.ts', 'Read-only: it never writes inside the fixture root.'),
          contains('scripts/check-evidence.ts', 'Read-only by default: it never writes inside the fixture root.'),
        ],
      },
      {
        id: 'R12',
        text: "Work continues from the baseline pushed to the repository and is delivered to that repository, so this Work Order's progress and delivery are recorded on the board",
        evidence: [note('every artifact of this Work Order is inside the baseline commit')],
        knownVerdict: BASELINE_DELIVERY,
      },
    ],
    acceptanceCriteria: [
      { id: 'AC1', text: 'The baseline test suite runs green with the workspace test command', evidence: [workspace] },
      {
        id: 'AC2',
        text: 'A test shows a regional admin submitting for another pharmacy in the same region is denied in the baseline',
        evidence: [
          test('delegated rows are denied today, which is exactly what CVS-DEMO-2841 changes'),
          test('CVS-DEMO-2841 baseline column is what the code does'),
        ],
      },
      { id: 'AC3', text: 'A test shows a submission for an unknown pharmacy is denied', evidence: [test('denies a draft whose target pharmacy is unknown (fails closed)')] },
      { id: 'AC4', text: 'A test shows an already-submitted request cannot be submitted again', evidence: [test('rejects a request that is already submitted')] },
      {
        id: 'AC5',
        text: 'Searching the test suite finds no test covering delegated regional submission',
        evidence: [contains('demo-target/docs/business-rules.md', 'No test covers a regional administrator submitting for another pharmacy')],
      },
      {
        id: 'AC6',
        text: 'Every manifest entry resolves to an existing file or symbol; a check reports any that do not',
        evidence: [command('pnpm check:manifest'), test('missing file'), test('missing symbol')],
      },
      { id: 'AC7', text: "The request-list test asserts the accessible name 'View details'", evidence: [test('exposes a "View details" action for each request')] },
      { id: 'AC8', text: 'Typecheck and lint pass on the seeded code', evidence: [command('pnpm typecheck'), command('pnpm lint')] },
      {
        id: 'AC9',
        text: 'The delivery for this Work Order shows up as commits in the repository on top of the baseline commit',
        evidence: [note("no commit on top of 78398ff carries this Work Order's artifacts")],
        knownVerdict: BASELINE_DELIVERY,
      },
    ],
  },

  {
    id: '6ea9b2e2',
    shortId: 'WO-6EA9B2',
    title: 'Build the Atlas investigation workspace shell on a labeled sample report',
    requirements: [
      {
        id: 'R1',
        text: "A sample investigation report for CVS-DEMO-2841 exists, passes the shared contract's validation, and is marked mode 'replay' with original mode 'synthetic-fixture'",
        evidence: [
          file('packages/demo-fixtures/reports/cvs-demo-2841.replay.json'),
          contains('packages/demo-fixtures/reports/cvs-demo-2841.replay.json', '"originalMode": "synthetic-fixture"'),
          test('loads as a completed recorded replay of a synthetic fixture'),
        ],
      },
      {
        id: 'R2',
        text: 'The workspace follows the spec §6.3 layout at 1440×900 and stays usable at a narrower width',
        evidence: [
          contains('apps/atlas-web/components/workspace.tsx', '<LeftRail'),
          contains('apps/atlas-web/components/workspace.tsx', '<CenterPanel'),
          contains('apps/atlas-web/components/workspace.tsx', '<Inspector'),
          contains('apps/atlas-web/components/workspace.tsx', '<Timeline'),
          test('fits the graph, tabs, inspector and timeline without horizontal overflow'),
          test('gives the centre panel more room when the inspector is collapsed'),
          note('observed at 1440×900 and at 375px during the exploratory pass; see docs/qa-report.md'),
        ],
      },
      {
        id: 'R3',
        text: "A visible 'Synthetic demo environment' label and a visible run-mode label ('Recorded replay') are always on screen",
        evidence: [
          contains('apps/atlas-web/components/header.tsx', 'Synthetic demo environment'),
          contains('apps/atlas-web/lib/provenance.ts', "replay: 'Recorded replay'"),
          test('is visible before, during and after the replay'),
          test('shows the synthetic environment label and never claims a live run'),
        ],
      },
      {
        id: 'R4',
        text: "Clicking 'Analyze change' starts a replay with a run ID, plays the timeline events in order, and progressively reveals graph nodes and findings",
        evidence: [
          test('moves from idle through running to completed'),
          test('are one per event, monotonic, and complete at the end'),
          test('is identical across two runs'),
        ],
      },
      {
        id: 'R5',
        text: 'The impact graph uses a stable layered layout, distinguishes dispositions and direct versus transitive paths, shows a legend, and supports zoom, pan, fit-to-view, reset and filtering by disposition',
        evidence: [
          test('is deterministic'),
          test('marks the first hop of a path as direct and later hops as transitive'),
          contains('apps/atlas-web/components/graph-view.tsx', 'Legend'),
          contains('apps/atlas-web/components/graph-view.tsx', 'fitView'),
          test('fits when the container changes size'),
        ],
      },
      {
        id: 'R6',
        text: 'Selecting a graph node or a finding highlights the other and opens the evidence inspector with path, line range, excerpt, why it is affected and recommended action',
        evidence: [
          contains('apps/atlas-web/lib/view-model.ts', 'highlightFor(report, state.selection)'),
          test('opens the inspector with the source path, line range and excerpt'),
        ],
      },
      {
        id: 'R7',
        text: "Findings can be filtered by severity and disposition, separating 'needs code change', 'verify behavior' and 'unknown — investigate'",
        evidence: [test('buckets findings by disposition'), contains('apps/atlas-web/components/filter-bar.tsx', 'withSeverity')],
      },
      {
        id: 'R8',
        text: 'The Behavior tab shows baseline versus proposed results side by side and highlights changed outcomes',
        evidence: [
          test('flags the regional in-region row as a changed outcome'),
          test('shows a baseline and a proposed column for every scenario row'),
        ],
      },
      {
        id: 'R9',
        text: 'The Plan tab shows ordered implementation steps with dependencies, and a test plan grouped by unit, integration, contract, UI and negative authorization, with existing tests separate from proposed ones',
        evidence: [test('orders plan steps after their dependencies'), test('places tests in QA/Evidence')],
      },
      {
        id: 'R10',
        text: 'Loading, empty, partial, failed and completed states are all rendered; an invalid report shows the validation errors and never a success state',
        evidence: [
          test('rejects the invalid fixture and names the failed rule'),
          test('keeps the failed fixture failed'),
          test('keeps the partial fixture partial'),
          test('shows a failed run as an alert with no success summary'),
          test('rejects an invalid report, names the failed rule and blocks the replay'),
        ],
      },
      {
        id: 'R11',
        text: "Core controls, findings list and evidence inspector are keyboard accessible, the graph's information is also available as a list, and reduced motion is respected",
        evidence: [
          test('moves between analysis views with the arrow keys'),
          test('reaches graph nodes as real buttons, usable without a mouse'),
          test('clears the selection when Escape is pressed'),
          test('names the panel its Hide button controls'),
          test('opens with the page heading, before any section heading'),
          file('apps/atlas-web/lib/use-reduced-motion.ts'),
          contains('apps/atlas-web/app/globals.css', 'prefers-reduced-motion'),
        ],
      },
      {
        id: 'R12',
        text: "Counts shown in summaries are derived from the report's entities, never hardcoded",
        evidence: [test('match entity tallies with no filters'), test('updates counts to the filtered subset')],
      },
      {
        id: 'R13',
        text: "Work continues from the baseline pushed to the repository and is delivered to that repository, so this Work Order's progress and delivery are recorded on the board",
        evidence: [note('every artifact of this Work Order is inside the baseline commit')],
        knownVerdict: BASELINE_DELIVERY,
      },
    ],
    acceptanceCriteria: [
      {
        id: 'AC1',
        text: "Selecting CVS-DEMO-2841 and clicking 'Analyze change' plays the replay to a completed state with 'Recorded replay' visible throughout",
        evidence: [test('is visible before, during and after the replay'), test('moves from idle through running to completed')],
      },
      {
        id: 'AC2',
        text: 'Selecting the permission policy node opens an inspector showing a path, line range and excerpt',
        evidence: [test('opens the inspector with the source path, line range and excerpt')],
      },
      {
        id: 'AC3',
        text: 'Filtering to verify_only shows the notification and reporting nodes and hides change_required ones, and the summary counts update to match',
        evidence: [
          test('keeps notification and reporting nodes and drops every change_required node'),
          test('updates counts to the filtered subset'),
          test('keeps chip counts and the node list coherent when a filter is applied'),
        ],
      },
      {
        id: 'AC4',
        text: 'Loading a report that fails validation shows an error naming the failed rule and no completed state',
        evidence: [test('rejects an invalid report, names the failed rule and blocks the replay')],
      },
      {
        id: 'AC5',
        text: "Loading a report with status 'failed' shows a failure state, not a success",
        evidence: [test('shows a failed run as an alert with no success summary'), test('records a failed outcome rather than completed')],
      },
      {
        id: 'AC6',
        text: 'Every finding, node and plan step can be reached and opened with the keyboard alone',
        evidence: [
          test('reaches graph nodes as real buttons, usable without a mouse'),
          contains('apps/atlas-web/components/findings-view.tsx', 'aria-pressed'),
          contains('apps/atlas-web/components/plan-view.tsx', 'aria-pressed'),
        ],
      },
      {
        id: 'AC7',
        text: 'Nowhere in the UI does the text claim live CHIRON execution',
        evidence: [
          test('never claims live CHIRON execution outside the mode-gated label'),
          test('shows the synthetic environment label and never claims a live run'),
        ],
      },
      {
        id: 'AC8',
        text: 'At 1440×900 the graph, tabs, inspector and timeline are all visible without horizontal scrolling',
        evidence: [
          test('fits the graph, tabs, inspector and timeline without horizontal overflow'),
          test('keeps the timeline on screen at 900 tall'),
          test('turns the inspector into a drawer only below the three-column breakpoint'),
          file('apps/atlas-web/lib/viewport.ts'),
          note(
            'the test resolves the layout at 1440×900 from the classes the components render, and the browser ' +
              'agrees with it: 252px 844px 344px, scrollWidth 1440 = clientWidth, inspector position static. ' +
              'It does not rasterize, so an overflow inside a column stays a visual check; see docs/qa-report.md',
          ),
        ],
      },
      {
        id: 'AC9',
        text: 'The delivery for this Work Order shows up as commits in the repository on top of the baseline commit',
        evidence: [note("no commit on top of 78398ff carries this Work Order's artifacts")],
        knownVerdict: BASELINE_DELIVERY,
      },
    ],
  },
];
