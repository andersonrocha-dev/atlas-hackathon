> **SYNTHETIC — fictional demo content.** This audit concerns the Atlas hackathon scaffold and its
> invented Pharmacy Operations Portal. No real architecture, policy or operations.

# Completion audit — the four scaffold Work Orders

Audited at baseline commit `78398ff`. Every verdict below cites a path, a test, a command or its
output. A verdict with no citation is recorded as *not verifiable*, never as met.

## The limitation that shapes this audit

WO-E551AA requires that this audit *"list every requirement and every acceptance criterion"* of
Work Orders 1e032e0e, b261c620, 351d1db4 and 6ea9b2e2, and that none be missing when compared
against the Work Orders' text.

**That text could not be read.** It lives on the Chiron board. The `darkplanner` MCP server, which
serves it, fails to connect (`CONNECTION_CLOSED`). A search of the working tree, the parent
directory and `~/Downloads` found only one identifier, in
`work/1e032e/.chiron-run.json` — no requirements, no acceptance criteria, for any of the four.

Reconstructing those requirements from the specification would be inventing them, which this Work
Order forbids. So:

- The requirement *"every requirement and every acceptance criterion is listed"* is **not met** for
  all four Work Orders, and every per-Work-Order verdict is **not verifiable**.
- What follows instead is an evidence-based record of what the repository actually contains for
  each Work Order's subject, using the subjects named in WO-E551AA itself. It is the strongest
  honest statement available, and it converts to a real audit the moment the four texts are at hand.

**To complete this audit:** export the four Work Orders the way WO-E551AA was exported (a markdown
file per Work Order), or restore the `darkplanner` connection. The verdict rows then become a
requirement-by-requirement table against that text.

## The second limitation: one baseline commit

The scaffold was built before the repository existed. All four Work Orders' output arrived in a
single baseline commit, `78398ff "Initial commit: Atlas AI Change Impact Analyzer"`, which is not
attributable to any one of them.

**Every verdict in this audit relies on that baseline commit rather than on a commit delivered for
its Work Order.** No Work Order has a commit, branch or changelog of its own. Where the sections
below say "delivered", they mean "present in the baseline commit", never "delivered and recorded by
that Work Order's run".

Work Order 1e032e0e additionally recorded no code delivery and no changelog when it was marked done
from Chiron Desktop. Its verdict here therefore rests entirely on repository contents, as
WO-E551AA's acceptance criteria require.

## 1e032e0e — Workspace and the shared investigation report contract

**Verdict: not verifiable** (requirement text unavailable). Repository evidence for the subject is
complete and self-consistent.

| What the repository contains | Evidence |
| --- | --- |
| pnpm workspace, Node 24 pinned, one command per task | `package.json`, `pnpm-workspace.yaml`, `.nvmrc`; `pnpm test`, `pnpm typecheck`, `pnpm lint` all run clean |
| `InvestigationReport` contract as Zod schemas with runtime validation | `packages/analysis-contracts/src/schemas.ts`, `validate.ts` |
| Cross-reference integrity beyond shape, with rule-coded issues | `packages/analysis-contracts/src/integrity.ts`, `issues.ts` |
| Relation semantics and impact direction for the spec §7.2 relations | `packages/analysis-contracts/src/relations.ts` |
| Contract test fixtures: valid, failed-empty, and 18 invalid variants | `packages/analysis-contracts/fixtures/`, `test/validate.test.ts` |
| An invalid report is rejected whole and names the broken rule | `apps/atlas-web/test/workspace-ui.test.tsx` — "rejects an invalid report, names the failed rule and blocks the replay" |

**Not evidenced:** partial reports are not implemented, though the contract models `status: 'partial'`.
Recorded in `chiron-memory/architectures.md` as a deliberate choice, not a gap found here.

## b261c620 — Business rules, tickets and dataset

**Verdict: not verifiable** (requirement text unavailable). Repository evidence for the subject is
complete and now machine-checked end to end.

| What the repository contains | Evidence |
| --- | --- |
| BR-01..BR-08 documented with stable IDs, enforcement and baseline status | `demo-target/docs/business-rules.md`; `pnpm check:ids` reads exactly eight rule headings |
| Three tickets with acceptance criteria | `packages/demo-fixtures/tickets/CVS-DEMO-{2841,2902,3017}.{json,md}`; 17 acceptance criteria resolve |
| Deterministic synthetic dataset, fixed seed | `packages/demo-fixtures/data/dataset.json` (seed 2841), `test/dataset.test.ts` |
| Negative identifiers for fail-closed cases | `dataset.json` → `negativeIdentifiers` (`PH-999`, `REQ-9001`) |
| 15-row scenario table tied to rules, criteria and dataset entities | `packages/demo-fixtures/scenarios/cvs-demo-2841.json`; `test/tickets.test.ts` |
| The dataset mirrors what the seeded code actually does | `packages/demo-fixtures/test/code-seam.test.ts` |
| Every artifact labelled synthetic; deny-list for sensitive content | `packages/demo-fixtures/test/hygiene.test.ts` |
| Every cross-artifact ID resolves | `pnpm check:ids` — 8 rules, 3 tickets, 17 criteria, 15 rows, 1 report, 26 `@rule` annotations |

**Defect found and corrected here:** the sample report carried a parallel acceptance-criterion ID
scheme (`ac-employee-own`…) for the nine criteria the ticket declares as `ac-2841-01`…`ac-2841-09`.
Nothing tied the two together, so the divergence survived. The nine texts matched one to one in the
same order; the report was re-pointed at the ticket's IDs and `check:ids` now fails on any future
divergence.

## 351d1db4 — Seeded Portal code and tests

**Verdict: not verifiable** (requirement text unavailable). Repository evidence for the subject is
complete; this is the area the evidence reconciliation corrected.

| What the repository contains | Evidence |
| --- | --- |
| Six services, a gateway, a portal UI and shared contracts | `demo-target/services/`, `apps/`, `shared/` — 24 source files |
| The baseline defect the primary scenario targets | `services/identity-access/permissions.ts:40-45` — `canSubmitRequest` compares the home pharmacy only |
| Authorization before any side effect | `services/request-service/submitRequest.ts:46-55` |
| Audit contract without a delegation attribute, as BR-06 states | `shared/contracts/audit.ts:15-22` |
| Consumers that already key off the target pharmacy | `routeNotification.ts:24-31`, `aggregateRequests.ts:25-36` |
| Tests covering employee scope, with the regional gap left open on purpose | `demo-target/tests/` — 7 files; the gap is declared as GAP-01 in `business-rules.md` |
| Architecture manifest resolving to real files, symbols and rules | `pnpm check:manifest` — 41 entries resolve |
| `@rule` annotations that all name declared rules | `pnpm check:ids` — 26 annotations resolve |

**Defect found and corrected here:** all 16 evidence entries of the sample report were authored from
the specification's illustrative snippets before this code existed, so none matched it. Corrected
below.

## 6ea9b2e2 — Workspace UI shell

**Verdict: not verifiable** (requirement text unavailable). Repository evidence for the subject is
complete, with one open defect.

| What the repository contains | Evidence |
| --- | --- |
| Workspace shell: rail, centre panel, inspector, timeline | `apps/atlas-web/components/` — 13 components |
| Truthful run-mode labelling, gated on the validated report | `lib/provenance.ts`; UI suite fails if `'Recorded replay'` is removed |
| Replay with progressive reveal, skip, and stale-run supersession | `lib/replay.ts`, `lib/workspace-state.ts`, `test/workspace-logic.test.ts` |
| Idle, running, completed, partial, failed and invalid states, with no false success | `components/center-panel.tsx`; UI suite covers each |
| Impact graph with a map and an equivalent list view | `components/graph-view.tsx`; list view carries the same nodes as buttons |
| Evidence inspector showing path, line range and verbatim excerpt | `components/inspector.tsx`; UI suite asserts the excerpt is shown, not paraphrased |
| Behavior matrix separating baseline from proposed, marking changed rows | `components/behavior-view.tsx` |
| Keyboard access to tabs and graph nodes; no positive `tabindex` | `test/workspace-ui.test.tsx` — keyboard group |
| Deterministic replay across repeated runs | `test/replay-determinism.test.tsx` — 9 tests |

**Open defect:** QA-01, the impact graph does not re-fit after a window resize. Steps to reproduce,
cause and workaround are in [docs/qa-report.md](qa-report.md). Not fixed here: WO-E551AA reports
missing work as a follow-up rather than building it.

## Evidence corrections

Every entry was re-anchored to the code it is about. Path and line range are editorial judgement;
each excerpt is copied verbatim from the file, so no content was invented. Verified by
`pnpm check:evidence`.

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

## Follow-ups

Reported, not built — WO-E551AA excludes implementing what the audit finds.

| # | Follow-up | Belongs to |
| --- | --- | --- |
| F-01 | Supply the four Work Orders' text, then complete this audit requirement by requirement | WO-E551AA, requirement "a completion audit covers each of the four scaffold Work Orders" |
| F-02 | Fix QA-01: re-fit the impact graph on container resize | 6ea9b2e2 (workspace UI shell) |
| F-03 | Fix QA-02 and its `aria-controls` asymmetry: dismiss the inspector drawer with `Escape` | 6ea9b2e2 |
| F-04 | Fix QA-03: order the headings so the `h1` precedes the rail's `h2`s | 6ea9b2e2 |
| F-05 | Decide whether `repositoryRevision` should be a real content hash of the fixture root (spec §7.1), which would retire the `provisional` label | 1e032e0e (report contract) |
| F-06 | Decide whether `minimal-report.json` should be re-pointed at real fixture paths or stay an illustrative schema fixture | 1e032e0e |
