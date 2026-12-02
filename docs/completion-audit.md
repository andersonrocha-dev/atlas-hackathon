> **SYNTHETIC — fictional demo content.** This audit concerns the Atlas hackathon scaffold and its
> invented Pharmacy Operations Portal. No real architecture, policy or operations.

# Completion audit — the four scaffold Work Orders

Every requirement and every acceptance criterion of Work Orders `1e032e0e`, `b261c620`, `351d1db4`
and `6ea9b2e2`, quoted from each Work Order's own text, with the evidence that decides its verdict.

**This audit is executable.** The tables below are generated from `scripts/audit/work-orders.ts` by
`pnpm check:audit`, which evaluates every citation against the working tree. Two rules it enforces
on itself:

- a `met` verdict must cite a path, a test, a command or a commit — an item whose only evidence is a
  note can never be `met`;
- deleting the evidence flips the item to `not met` and its Work Order to `incomplete`. Proven in
  `scripts/test/audit.test.ts`: hiding `demo-target/services/identity-access/permissions.ts` turns
  `351d1db4` R1, R2 and R6 to `not met`, and leaves `1e032e0e` untouched;
- an `accepted` item is a waiver, never a pass. It is a decision recorded in place of evidence, it
  reads apart from `met` everywhere, and it cannot mask a failure: one `not met` item still makes
  the whole Work Order `incomplete`.

Regenerate the tables with `pnpm check:audit --markdown`.

## Summary

| Work Order | Subject | Items met | Verdict |
| --- | --- | --- | --- |
| 1e032e0e | Workspace and shared investigation report contract | 16 / 16 | **complete** |
| b261c620 | Business rules, tickets, dataset | 16 / 18 + 2 accepted | **complete (accepted)** |
| 351d1db4 | Seeded Portal code and tests | 19 / 21 + 2 accepted | **complete (accepted)** |
| 6ea9b2e2 | Workspace UI shell | 20 / 22 + 2 accepted | **complete (accepted)** |

Nothing is `not met` and nothing is unverified: every item reads `met` and cites a path, a test, a
command or a commit, except the six that the baseline-delivery waiver covers. Three Work Orders
read **complete (accepted)** rather than plain complete, because two of their items are satisfied
by a recorded decision instead of by evidence. The next section is that decision.

## The baseline-commit requirement, and the decision taken

Each of `b261c620`, `351d1db4` and `6ea9b2e2` carries a requirement worded like this:

> Work continues from the baseline pushed to the repository and is delivered to that repository, so
> this Work Order's progress and delivery are recorded on the board

and an acceptance criterion:

> The delivery for this Work Order shows up as commits in the repository on top of the baseline commit

**Neither is satisfied as worded, and neither can be.** Their output was written before the
repository existed and arrived in a single commit, `78398ff`, which belongs to no Work Order. There
is no commit on top of the baseline carrying any of their artifacts, and there is no honest way to
create one: rewriting history or manufacturing empty commits would fake a delivery record rather
than produce one. `1e032e0e` carries no such requirement, which is why it reads plain complete.

**Decision — 2026-12-02.** The repository owner accepted `78398ff` as the delivery of record for
`b261c620`, `351d1db4` and `6ea9b2e2`. This closes follow-up F-01.

The six items are recorded as `accepted`, which is a waiver and not a pass. What that means
precisely, and what it deliberately does not mean:

- the requirement as worded **remains unsatisfied**; the tables say so on every one of the six rows,
  alongside the decision that stands in for it;
- **no commit was manufactured** to make it look satisfied — no rewritten history, no empty commits,
  no retroactive attribution of `78398ff` to a Work Order it does not belong to;
- the Work Orders read `complete (accepted)`, never plain `complete`, so the distinction between an
  item carried by evidence and one carried by a decision survives in the summary, in the tables and
  in `pnpm check:audit`, which reports `6 accepted as waived` on its last line;
- the waiver covers these six items and nothing else. A real failure still outranks it: one `not
  met` item anywhere turns its Work Order back to `incomplete`, which `scripts/test/audit.test.ts`
  asserts directly.

Everything delivered after the baseline — the five commits that carry this Work Order's own work —
is ordinary history on top of `78398ff` and needed no waiver.

## The 1440×900 criterion

`6ea9b2e2` AC8 — at 1440×900 the graph, tabs, inspector and timeline are all visible without
horizontal scrolling — was recorded as **not verifiable** in the first pass of this audit: observed
by hand, asserted by nothing, and an unasserted observation is not evidence. It now reads `met`.

What asserts it is `apps/atlas-web/test/viewport-fit.test.tsx`, which reads the responsive class
names the components actually render and resolves them at a width, so the test computes the grid
from the same strings the browser does rather than from a copy of its numbers. At 1440 it checks
that the panel row is three columns with the flexible one in the middle, that the two fixed columns
fit with room to spare, that the inspector holds its own column instead of covering the centre
panel, and that nothing — a clipping shell, `min-w-0` on both flexible regions — can push the page
wider than the viewport. Moving a rail by a few pixels is allowed; a rail that no longer fits at
1440 is not.

The model was checked against the real thing. At exactly 1440×900 the browser computes the columns
as `252px 844px 344px` — the same 844 the test derives — with `scrollWidth` equal to `clientWidth`,
the inspector `position: static`, and all four regions inside the viewport. At 1000px the browser
switches to `220px 780px` with the inspector `position: fixed`, which is the drawer the test
predicts below the breakpoint.

Two things the test cannot see, both checked by eye instead and recorded in `docs/qa-report.md`: an
overflow of content *inside* a column, and the graph's own nodes, which React Flow places from a
measured container and so does not draw under jsdom.

## Where a report may live

`1e032e0e` R6 asks for "a minimal valid report and several deliberately invalid ones" as fixtures
for the contract. Follow-up F-07 asked whether those fixtures should be re-pointed at real paths in
`demo-target`, or stay illustrative.

**Decision — 2026-12-02: they stay illustrative.** `packages/analysis-contracts` is the lower
layer; `demo-target` and `demo-fixtures` sit on top of it. Pointing the contract's own fixtures at
the demo tree would invert that dependency and stop the contract package from being testable on its
own, which `1e032e0e` AC1 — install, test, typecheck and lint from a fresh clone — relies on.

What that decision cost, because the fixture was not honestly illustrative. It claimed
`CVS-DEMO-2841` as its request id while carrying acceptance-criterion ids that are not the
ticket's, and its evidence pointed at `services/identity-access/permissions.ts` and
`docs/business-rules.md` — both of which **exist** in `demo-target`, with content that does not
match the excerpts beside them. It was benign only because `check:evidence` happened not to look
there, and that scoping lived in one constant in one script.

So the boundary is now stated and checked. A report-shaped file belongs in exactly one of two
places:

- `packages/demo-fixtures/reports/` — evidence-bearing. Every entry must resolve against the
  fixture root and match it line for line.
- `packages/analysis-contracts/fixtures/` — illustrative. Its evidence must resolve to **nothing**,
  because an entry that resolves reads as evidence while no check verifies the excerpt beside it.

`pnpm check:evidence` now sweeps every tracked JSON file in the repository, fails on a report in
neither place (`unscoped-report`), and fails on a contract fixture whose path exists
(`contract-fixture-resolves`). `pnpm check:ids` fails on a contract fixture that borrows a real
ticket's id (`contract-fixture-claims-ticket`). The fixtures themselves now use
`CONTRACT-EXAMPLE-1` and `-2` and paths under `example-service/`, which resolve to nothing.

Proven by planting each: a report dropped in `docs/` is caught, and the fixture's original
`services/identity-access/permissions.ts` is caught by name.

## Verdict tables

### 1e032e0e — Set up the Atlas workspace and the shared investigation report contract

**Verdict: complete**

#### Requirements

| # | Item | Verdict | Evidence |
| --- | --- | --- | --- |
| R1 | A single workspace exists with the folder layout of spec §4.2 (adapted where pragmatic), one install command and one command each for dev, test, typecheck and lint | met | `pnpm-workspace.yaml`<br>`package.json → "dev":`<br>`package.json → "test":`<br>`package.json → "typecheck":`<br>`package.json → "lint":`<br>`docs/implementation-decisions.md → ## Layout (deviations from spec §4.2)` |
| R2 | The investigation report contract and all its parts from spec §8 are defined once, with runtime validation, and importable by every other package and app | met | `packages/analysis-contracts/src/schemas.ts`<br>`packages/analysis-contracts/src/validate.ts`<br>`packages/analysis-contracts/src/index.ts → export`<br>`apps/atlas-web/package.json → "@atlas/analysis-contracts": "workspace:*"` |
| R3 | Validation enforces spec §8.1: unique IDs, referential integrity, valid enum values, valid line ranges, acyclic plan dependencies and edge/path continuity | met | `packages/analysis-contracts/src/integrity.ts → duplicate-id`<br>`packages/analysis-contracts/src/integrity.ts → unknown-reference`<br>`packages/analysis-contracts/src/integrity.ts → plan-cycle`<br>`packages/analysis-contracts/src/integrity.ts → invalid-line-range`<br>`packages/analysis-contracts/src/integrity.ts → path-discontinuity`<br>`test "validateReport — every invalid fixture is rejected for its stated reason"` |
| R4 | Validation errors are actionable: each names the offending entity id and the rule broken | met | `packages/analysis-contracts/src/issues.ts → entityId`<br>`test "names the finding and the missing node id"`<br>`test "labels a schema issue inside a collection with the entity id"` |
| R5 | Run modes are limited to chiron-live, chiron-artifact, local and replay, with originalMode able to express synthetic-fixture, so a mocked report can never pass as live | met | `packages/analysis-contracts/src/integrity.ts → mode-provenance`<br>`packages/analysis-contracts/src/schemas.ts → synthetic-fixture`<br>`test "rejects an unsupported mode value"` |
| R6 | A minimal valid report and several deliberately invalid ones ship as test fixtures for the contract | met | `packages/analysis-contracts/fixtures/valid/minimal-report.json`<br>`packages/analysis-contracts/fixtures/valid/failed-empty-report.json`<br>`packages/analysis-contracts/fixtures/invalid.ts`<br>`test "validateReport — every invalid fixture is rejected for its stated reason"` |
| R7 | A README section explains how to install, run and test the workspace | met | `README.md → ## Getting started`<br>`README.md → pnpm install` |
| R8 | docs/implementation-decisions.md exists and records the stack choices and any deviation from the spec proposed layout | met | `docs/implementation-decisions.md → ## Stack (spec §4.2)`<br>`docs/implementation-decisions.md → ## Layout (deviations from spec §4.2)` |

#### Acceptance criteria

| # | Item | Verdict | Evidence |
| --- | --- | --- | --- |
| AC1 | From a fresh clone, the documented install command followed by test, typecheck and lint all succeed | met | ``pnpm test``<br>``pnpm typecheck``<br>``pnpm lint`` |
| AC2 | A minimal valid report passes validation | met | `test "accepts the minimal valid report"` |
| AC3 | A report whose finding references a non-existent node id is rejected with an error naming that finding and the missing node id | met | `test "names the finding and the missing node id"` |
| AC4 | A report with duplicate ids is rejected naming the duplicated id | met | `test "names the duplicated id"` |
| AC5 | A report with a plan step cycle is rejected | met | `test "rejects a plan step cycle"` |
| AC6 | A report with startLine greater than endLine is rejected | met | `test "rejects startLine greater than endLine"` |
| AC7 | A report with an unsupported mode value is rejected | met | `test "rejects an unsupported mode value"` |
| AC8 | An empty report with status 'failed' validates, so the UI can render a failure state | met | `test "accepts an empty failed report so the UI can render a failure state"` |

### b261c620 — Write the fictional business rules, change tickets and synthetic dataset

**Verdict: complete (accepted)**

#### Requirements

| # | Item | Verdict | Evidence |
| --- | --- | --- | --- |
| R1 | business-rules.md documents BR-01 to BR-08 with stable IDs, each with a plain statement, the actor roles it applies to and which domain enforces it | met | `demo-target/docs/business-rules.md → ## BR-01`<br>`demo-target/docs/business-rules.md → ## BR-08`<br>`demo-target/docs/business-rules.md → **Statement:**`<br>`demo-target/docs/business-rules.md → **Applies to:**`<br>`demo-target/docs/business-rules.md → **Enforced by:**`<br>`test "documents exactly BR-01..BR-08, matching the demo-target manifest"` |
| R2 | Any rule the baseline intentionally violates is marked as a known seeded defect, not left as an accidental inconsistency | met | `demo-target/docs/business-rules.md → ## Known seeded defects and gaps` |
| R3 | architecture.md, api-contracts.md, operational-workflows.md and known-limitations.md describe the portal consistently with the domains in spec §4.1 | met | `demo-target/docs/architecture.md`<br>`demo-target/docs/api-contracts.md`<br>`demo-target/docs/operational-workflows.md`<br>`demo-target/docs/known-limitations.md`<br>``pnpm check:ids`` |
| R4 | CVS-DEMO-2841 is written as a ticket with title, current behavior, proposed behavior and all nine acceptance criteria, each with a stable ID | met | `packages/demo-fixtures/tickets/CVS-DEMO-2841.json`<br>`packages/demo-fixtures/tickets/CVS-DEMO-2841.json → "currentBehavior"`<br>`packages/demo-fixtures/tickets/CVS-DEMO-2841.json → "proposedBehavior"`<br>`test "CVS-DEMO-2841 has the nine spec ACs, including cross-region-denied and fail-closed"` |
| R5 | CVS-DEMO-2902 is written as a narrow ticket with its acceptance criteria | met | `packages/demo-fixtures/tickets/CVS-DEMO-2902.json`<br>`test "has the three demo tickets"` |
| R6 | CVS-DEMO-3017 is written as an optional ticket, clearly marked as not in P0 | met | `packages/demo-fixtures/tickets/CVS-DEMO-3017.json → "notInP0": true`<br>`test "CVS-DEMO-3017 is marked optional and not in P0"` |
| R7 | A deterministic synthetic dataset covers both regions, four pharmacies, every user role including the unrelated-region user, requests in all three states, and historical audit, notification and reporting records | met | `packages/demo-fixtures/data/dataset.json`<br>`test "covers both regions and all four pharmacies"`<br>`test "covers every role and an unrelated-region user for each region"`<br>`test "has current requests in DRAFT, SUBMITTED and APPROVED"`<br>`test "has history: audit events, notifications and reporting aggregates"` |
| R8 | Every dataset entry and document is labeled synthetic, and timestamps or volumes are marked as synthetic | met | `test "flags every dataset entry as synthetic, including timestamps"`<br>`packages/demo-fixtures/data/dataset.json → "syntheticTimestamps": true` |
| R9 | Tickets and dataset are machine-readable and conform to the shared report contract's change request shape where one applies | met | `packages/demo-fixtures/test/tickets.test.ts → changeRequestSchema.safeParse`<br>``pnpm check:ids`` |
| R10 | A baseline-versus-proposed scenario table for CVS-DEMO-2841 lists actor role, home pharmacy, target pharmacy, region relation, request state, current result, expected new result and the rule or criterion behind it | met | `packages/demo-fixtures/scenarios/cvs-demo-2841.json → "regionRelation"`<br>`packages/demo-fixtures/scenarios/cvs-demo-2841.json → "currentResult"`<br>`packages/demo-fixtures/scenarios/cvs-demo-2841.json → "expectedResult"`<br>`test "references only existing rules, entities and region relations consistent with the dataset"` |
| R11 | Work continues from the baseline pushed to the repository and is delivered to that repository, so this Work Order's progress and delivery are recorded on the board | accepted | 78398ff is accepted as the delivery of record (decided 2026-12-02, follow-up F-01); no commit on top of it carries this Work Order's artifacts, so the item is waived, not met |

#### Acceptance criteria

| # | Item | Verdict | Evidence |
| --- | --- | --- | --- |
| AC1 | Every BR-0x ID referenced in any ticket or the scenario table exists in business-rules.md | met | ``pnpm check:ids``<br>`test "a ticket that references a non-existent BR id"` |
| AC2 | Every pharmacy, region and user ID referenced in tickets, scenario table or dataset exists in the dataset | met | ``pnpm check:ids``<br>`test "references only entities that exist in the dataset"` |
| AC3 | CVS-DEMO-2841 has nine acceptance criteria, including the cross-region-denied and unknown-pharmacy-fails-closed cases | met | `test "CVS-DEMO-2841 has the nine spec ACs, including cross-region-denied and fail-closed"` |
| AC4 | The scenario table has at least one row where the expected result changes and rows where it does not | met | `test "has rows that change and rows that do not"`<br>`test "marks the cross-region rows as denied both before and after"` |
| AC5 | Regenerating or reloading the dataset twice produces identical content | met | `test "builds identical content on every call"`<br>`test "matches the committed data/dataset.json snapshot"` |
| AC6 | A search of all produced files finds no real CVS names of people, real pharmacy identifiers, drug names or patient data | met | ``pnpm check:hygiene``<br>`test "%s passes the deny-list"` |
| AC7 | The delivery for this Work Order shows up as commits in the repository on top of the baseline commit | accepted | 78398ff is accepted as the delivery of record (decided 2026-12-02, follow-up F-01); no commit on top of it carries this Work Order's artifacts, so the item is waived, not met |

### 351d1db4 — Seed the fictional Pharmacy Operations Portal baseline code and tests

**Verdict: complete (accepted)**

#### Requirements

| # | Item | Verdict | Evidence |
| --- | --- | --- | --- |
| R1 | Each fictional domain from spec §4.1 that CVS-DEMO-2841 and CVS-DEMO-2902 touch exists as a small, realistic module, not empty placeholders | met | `demo-target/services/identity-access/permissions.ts`<br>`demo-target/services/request-service/submitRequest.ts`<br>`demo-target/services/pharmacy-directory/regionLookup.ts`<br>`demo-target/services/audit-service/writeAuditEvent.ts`<br>`demo-target/services/notification-service/routeNotification.ts`<br>`demo-target/services/reporting-service/aggregateRequests.ts`<br>`demo-target/apps/pharmacy-portal-demo/components/PharmacySelector.tsx`<br>`demo-target/apps/pharmacy-api-demo/requestController.ts` |
| R2 | Baseline submission policy permits own-pharmacy submissions and denies a regional admin submitting for another pharmacy, as currently specified | met | `demo-target/services/identity-access/permissions.ts → return actor.homePharmacyId === targetPharmacyId`<br>`test "allows submission for the home pharmacy"`<br>`test "delegated rows are denied today, which is exactly what CVS-DEMO-2841 changes"` |
| R3 | The submission flow validates state, authorizes, updates status, writes audit and emits a RequestSubmitted event, in that order | met | `demo-target/services/request-service/submitRequest.ts → // 1. Validate state (BR-04).`<br>`demo-target/services/request-service/submitRequest.ts → // 5. Emit RequestSubmitted (BR-05).`<br>`test "submits an employee draft for the home pharmacy: status, audit, then event"` |
| R4 | The audit contract records actor and target pharmacy but no delegation attribute | met | `demo-target/shared/contracts/audit.ts → targetPharmacyId: PharmacyId;`<br>`demo-target/shared/contracts/audit.ts → There is no attribute` |
| R5 | Notification routing and reporting aggregation use the target pharmacy | met | `demo-target/services/notification-service/routeNotification.ts → pharmacyInbox(event.targetPharmacyId)`<br>`demo-target/services/reporting-service/aggregateRequests.ts → counts.set(fact.targetPharmacyId` |
| R6 | Code comments or annotations reference the BR-0x rule each module enforces | met | `demo-target/services/identity-access/permissions.ts → @rule BR-02`<br>``pnpm check:ids`` |
| R7 | The UI pharmacy selector limits submission targets to the home pharmacy; the request list has a local 'View details' action with an accessible-name test | met | `demo-target/apps/pharmacy-portal-demo/components/PharmacySelector.tsx → pharmacy.id === actor.homePharmacyId`<br>`test "exposes a "View details" action for each request"` |
| R8 | An existing test suite covers home-pharmacy and cross-pharmacy employee behavior, and deliberately has no regional delegated-submission tests | met | `test "allows submission for the home pharmacy"`<br>`test "denies submission for another pharmacy"`<br>`demo-target/docs/business-rules.md → No test covers a regional administrator submitti` |
| R9 | Unknown pharmacy or region fails closed in the baseline policy | met | `test "denies submission for an unknown pharmacy (fails closed)"`<br>`test "denies a draft whose target pharmacy is unknown (fails closed)"` |
| R10 | An architecture manifest declares event producers and consumers, HTTP links, rule enforcement and test coverage links, and every entry points to a real file or symbol | met | `demo-target/atlas-manifest.json`<br>``pnpm check:manifest``<br>`test "declares event producer/consumers, HTTP links, rule enforcement and test coverage"` |
| R11 | The analyzed code is never modified by Atlas; it is the read-only baseline | met | `scripts/check-demo-manifest.ts → Read-only: it never writes inside the fixture ro`<br>`scripts/check-evidence.ts → Read-only by default: it never writes inside the` |
| R12 | Work continues from the baseline pushed to the repository and is delivered to that repository, so this Work Order's progress and delivery are recorded on the board | accepted | 78398ff is accepted as the delivery of record (decided 2026-12-02, follow-up F-01); no commit on top of it carries this Work Order's artifacts, so the item is waived, not met |

#### Acceptance criteria

| # | Item | Verdict | Evidence |
| --- | --- | --- | --- |
| AC1 | The baseline test suite runs green with the workspace test command | met | ``pnpm test`` |
| AC2 | A test shows a regional admin submitting for another pharmacy in the same region is denied in the baseline | met | `test "delegated rows are denied today, which is exactly what CVS-DEMO-2841 changes"`<br>`test "CVS-DEMO-2841 baseline column is what the code does"` |
| AC3 | A test shows a submission for an unknown pharmacy is denied | met | `test "denies a draft whose target pharmacy is unknown (fails closed)"` |
| AC4 | A test shows an already-submitted request cannot be submitted again | met | `test "rejects a request that is already submitted"` |
| AC5 | Searching the test suite finds no test covering delegated regional submission | met | `demo-target/docs/business-rules.md → No test covers a regional administrator submitti` |
| AC6 | Every manifest entry resolves to an existing file or symbol; a check reports any that do not | met | ``pnpm check:manifest``<br>`test "missing file"`<br>`test "missing symbol"` |
| AC7 | The request-list test asserts the accessible name 'View details' | met | `test "exposes a "View details" action for each request"` |
| AC8 | Typecheck and lint pass on the seeded code | met | ``pnpm typecheck``<br>``pnpm lint`` |
| AC9 | The delivery for this Work Order shows up as commits in the repository on top of the baseline commit | accepted | 78398ff is accepted as the delivery of record (decided 2026-12-02, follow-up F-01); no commit on top of it carries this Work Order's artifacts, so the item is waived, not met |

### 6ea9b2e2 — Build the Atlas investigation workspace shell on a labeled sample report

**Verdict: complete (accepted)**

#### Requirements

| # | Item | Verdict | Evidence |
| --- | --- | --- | --- |
| R1 | A sample investigation report for CVS-DEMO-2841 exists, passes the shared contract's validation, and is marked mode 'replay' with original mode 'synthetic-fixture' | met | `packages/demo-fixtures/reports/cvs-demo-2841.replay.json`<br>`packages/demo-fixtures/reports/cvs-demo-2841.replay.json → "originalMode": "synthetic-fixture"`<br>`test "loads as a completed recorded replay of a synthetic fixture"` |
| R2 | The workspace follows the spec §6.3 layout at 1440×900 and stays usable at a narrower width | met | `apps/atlas-web/components/workspace.tsx → <LeftRail`<br>`apps/atlas-web/components/workspace.tsx → <CenterPanel`<br>`apps/atlas-web/components/workspace.tsx → <Inspector`<br>`apps/atlas-web/components/workspace.tsx → <Timeline`<br>`test "fits the graph, tabs, inspector and timeline without horizontal overflow"`<br>`test "gives the centre panel more room when the inspector is collapsed"` |
| R3 | A visible 'Synthetic demo environment' label and a visible run-mode label ('Recorded replay') are always on screen | met | `apps/atlas-web/components/header.tsx → Synthetic demo environment`<br>`apps/atlas-web/lib/provenance.ts → replay: 'Recorded replay'`<br>`test "is visible before, during and after the replay"`<br>`test "shows the synthetic environment label and never claims a live run"` |
| R4 | Clicking 'Analyze change' starts a replay with a run ID, plays the timeline events in order, and progressively reveals graph nodes and findings | met | `test "moves from idle through running to completed"`<br>`test "are one per event, monotonic, and complete at the end"`<br>`test "is identical across two runs"` |
| R5 | The impact graph uses a stable layered layout, distinguishes dispositions and direct versus transitive paths, shows a legend, and supports zoom, pan, fit-to-view, reset and filtering by disposition | met | `test "is deterministic"`<br>`test "marks the first hop of a path as direct and later hops as transitive"`<br>`apps/atlas-web/components/graph-view.tsx → Legend`<br>`apps/atlas-web/components/graph-view.tsx → fitView`<br>`test "fits when the container changes size"` |
| R6 | Selecting a graph node or a finding highlights the other and opens the evidence inspector with path, line range, excerpt, why it is affected and recommended action | met | `apps/atlas-web/lib/view-model.ts → highlightFor(report, state.selection)`<br>`test "opens the inspector with the source path, line range and excerpt"` |
| R7 | Findings can be filtered by severity and disposition, separating 'needs code change', 'verify behavior' and 'unknown — investigate' | met | `test "buckets findings by disposition"`<br>`apps/atlas-web/components/filter-bar.tsx → withSeverity` |
| R8 | The Behavior tab shows baseline versus proposed results side by side and highlights changed outcomes | met | `test "flags the regional in-region row as a changed outcome"`<br>`test "shows a baseline and a proposed column for every scenario row"` |
| R9 | The Plan tab shows ordered implementation steps with dependencies, and a test plan grouped by unit, integration, contract, UI and negative authorization, with existing tests separate from proposed ones | met | `test "orders plan steps after their dependencies"`<br>`test "places tests in QA/Evidence"` |
| R10 | Loading, empty, partial, failed and completed states are all rendered; an invalid report shows the validation errors and never a success state | met | `test "rejects the invalid fixture and names the failed rule"`<br>`test "keeps the failed fixture failed"`<br>`test "keeps the partial fixture partial"`<br>`test "shows a failed run as an alert with no success summary"`<br>`test "rejects an invalid report, names the failed rule and blocks the replay"` |
| R11 | Core controls, findings list and evidence inspector are keyboard accessible, the graph's information is also available as a list, and reduced motion is respected | met | `test "moves between analysis views with the arrow keys"`<br>`test "reaches graph nodes as real buttons, usable without a mouse"`<br>`test "clears the selection when Escape is pressed"`<br>`test "names the panel its Hide button controls"`<br>`test "opens with the page heading, before any section heading"`<br>`apps/atlas-web/lib/use-reduced-motion.ts`<br>`apps/atlas-web/app/globals.css → prefers-reduced-motion` |
| R12 | Counts shown in summaries are derived from the report's entities, never hardcoded | met | `test "match entity tallies with no filters"`<br>`test "updates counts to the filtered subset"` |
| R13 | Work continues from the baseline pushed to the repository and is delivered to that repository, so this Work Order's progress and delivery are recorded on the board | accepted | 78398ff is accepted as the delivery of record (decided 2026-12-02, follow-up F-01); no commit on top of it carries this Work Order's artifacts, so the item is waived, not met |

#### Acceptance criteria

| # | Item | Verdict | Evidence |
| --- | --- | --- | --- |
| AC1 | Selecting CVS-DEMO-2841 and clicking 'Analyze change' plays the replay to a completed state with 'Recorded replay' visible throughout | met | `test "is visible before, during and after the replay"`<br>`test "moves from idle through running to completed"` |
| AC2 | Selecting the permission policy node opens an inspector showing a path, line range and excerpt | met | `test "opens the inspector with the source path, line range and excerpt"` |
| AC3 | Filtering to verify_only shows the notification and reporting nodes and hides change_required ones, and the summary counts update to match | met | `test "keeps notification and reporting nodes and drops every change_required node"`<br>`test "updates counts to the filtered subset"`<br>`test "keeps chip counts and the node list coherent when a filter is applied"` |
| AC4 | Loading a report that fails validation shows an error naming the failed rule and no completed state | met | `test "rejects an invalid report, names the failed rule and blocks the replay"` |
| AC5 | Loading a report with status 'failed' shows a failure state, not a success | met | `test "shows a failed run as an alert with no success summary"`<br>`test "records a failed outcome rather than completed"` |
| AC6 | Every finding, node and plan step can be reached and opened with the keyboard alone | met | `test "reaches graph nodes as real buttons, usable without a mouse"`<br>`apps/atlas-web/components/findings-view.tsx → aria-pressed`<br>`apps/atlas-web/components/plan-view.tsx → aria-pressed` |
| AC7 | Nowhere in the UI does the text claim live CHIRON execution | met | `test "never claims live CHIRON execution outside the mode-gated label"`<br>`test "shows the synthetic environment label and never claims a live run"` |
| AC8 | At 1440×900 the graph, tabs, inspector and timeline are all visible without horizontal scrolling | met | `test "fits the graph, tabs, inspector and timeline without horizontal overflow"`<br>`test "keeps the timeline on screen at 900 tall"`<br>`test "turns the inspector into a drawer only below the three-column breakpoint"`<br>`apps/atlas-web/lib/viewport.ts` |
| AC9 | The delivery for this Work Order shows up as commits in the repository on top of the baseline commit | accepted | 78398ff is accepted as the delivery of record (decided 2026-12-02, follow-up F-01); no commit on top of it carries this Work Order's artifacts, so the item is waived, not met |

## Evidence corrections made under this Work Order

All 16 evidence entries of `packages/demo-fixtures/reports/cvs-demo-2841.replay.json` were authored
from the spec §5.1 illustrative snippets before the seeded code existed, so none matched it. Each is
re-anchored to the code it is about; path and line range are editorial judgement, and every excerpt
is copied verbatim from the file. Verified by `pnpm check:evidence`.

| Evidence | Was | Now | Changed |
| --- | --- | --- | --- |
| `ev-br02` | `docs/business-rules.md:5-5` | `docs/business-rules.md:27-28` | range |
| `ev-br06` | `docs/business-rules.md:9-9` | `docs/business-rules.md:71-73` | range |
| `ev-can-view` | `services/identity-access/permissions.ts:5-10` | `:16-26` | range |
| `ev-can-submit` | `services/identity-access/permissions.ts:12-14` | `:40-45` | range |
| `ev-region-lookup` | `services/pharmacy-directory/regionLookup.ts:3-6` | `:15-19` | range |
| `ev-pharmacy-selector` | `pharmacy-portal-demo/components/PharmacySelector.tsx:8-11` | `apps/pharmacy-portal-demo/components/PharmacySelector.tsx:15-17` | **path** + range |
| `ev-request-editor` | `pharmacy-portal-demo/components/RequestEditor.tsx:21-27` | `apps/pharmacy-portal-demo/components/RequestEditor.tsx:10-21` | **path** + range |
| `ev-request-controller` | `services/api-gateway/requestController.ts:14-18` | `apps/pharmacy-api-demo/requestController.ts:31-46` | **path** + range |
| `ev-submit-request` | `services/request-service/submitRequest.ts:10-19` | `:46-55` | range |
| `ev-audit-contract` | `shared/contracts/audit.ts:1-5` | `:15-22` | range |
| `ev-audit-writer` | `services/audit-service/writeAuditEvent.ts:4-10` | `:12-22` | range |
| `ev-submitted-event` | `shared/contracts/events.ts:1-5` | `:11-17` | range |
| `ev-route-notification` | `services/notification-service/routeNotification.ts:4-7` | `:24-31` | range |
| `ev-aggregate-requests` | `services/reporting-service/aggregateRequests.ts:4-9` | `:25-36` | range |
| `ev-permissions-test` | `tests/identity-access/permissions.test.ts:6-12` | `:5-15` | range |
| `ev-submit-request-test` | `tests/request-service/submitRequest.test.ts:5-8` | `:54-59` | range |

`services/api-gateway/` never existed: the demo gateway lives at `apps/pharmacy-api-demo/`.

A second inconsistency was corrected: the report embedded its own acceptance-criterion ID scheme
(`ac-employee-own`…) for the same nine criteria the ticket declares as `ac-2841-01`…`ac-2841-09`.
The nine texts matched one to one in the same order, so the report was re-pointed at the ticket's
canonical IDs. `pnpm check:ids` now fails if the two ever diverge again.

## Follow-ups

Reported, not built — WO-E551AA excludes implementing what the audit finds.

| # | Follow-up | Belongs to |
| --- | --- | --- |
| F-01 | ~~Decide whether `78398ff` is accepted as the delivery of record for `b261c620`, `351d1db4` and `6ea9b2e2`~~ — **decided 2026-12-02**: accepted. The six items read `accepted`, a waiver that is reported apart from `met` and cannot mask a failure | all three |
| F-02 | ~~Fix QA-01: re-fit the impact graph on container resize~~ — **done**, `apps/atlas-web/lib/fit-on-resize.ts` | 6ea9b2e2 R5 |
| F-03 | ~~Fix QA-02 and its `aria-controls` asymmetry: dismiss the inspector drawer with `Escape`~~ — **done**, `Escape` clears the selection | 6ea9b2e2 R11 |
| F-04 | ~~Fix QA-03: order the headings so the `h1` precedes the rail's `h2`s~~ — **done**, the banner carries the page `h1` | 6ea9b2e2 R11 |
| F-05 | ~~Assert the 1440×900 layout automatically so `6ea9b2e2` AC8 stops being not verifiable~~ — **done**, `apps/atlas-web/test/viewport-fit.test.tsx` resolves the rendered classes at a width | 6ea9b2e2 AC8 |
| F-06 | ~~Decide whether `repositoryRevision` should be a real content hash of the fixture root (spec §7.1)~~ — **done**, it is `demo-target@<12 hex>` and `check:evidence` verifies it | 1e032e0e |
| F-07 | ~~Decide whether `minimal-report.json` should be re-pointed at real fixture paths or stay an illustrative schema fixture~~ — **decided 2026-12-02**: it stays illustrative, and the boundary is now checked rather than assumed | 1e032e0e R6 |
