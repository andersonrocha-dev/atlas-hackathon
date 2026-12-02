# decision

A choice made and the reasoning behind it — the path taken over the alternatives.

## TypeScript is pinned to `~6.0` (6.0.3) even though 7.x is the latest release

What: TypeScript is pinned to `~6.0` (6.0.3) even though 7.x is the latest release · Why: typescript-eslint 8.74 declares peer `typescript >=4.8.4 <6.1.0`, so 7.x breaks lint · Where: root package.json, chiron-memory/gotchas.md · Learned: revisit the pin when typescript-eslint supports TS 7. <!-- id: 2026-12-02T01:36:32.996Z-0 -->

## `GraphEdge.relation` is a fixed enum of the eight spec §7.2 relations instead of a free s…

What: `GraphEdge.relation` is a fixed enum of the eight spec §7.2 relations instead of a free string · Why: path-orientation (impact direction) can't be validated without a known relation set; deviation from the spec's §8 type · Where: packages/analysis-contracts/src/schemas.ts, src/relations.ts · Learned: adding a relation means editing the enum list and the direction/propagation table in one place. <!-- id: 2026-12-02T01:36:32.996Z-1 -->

## Ids must be unique across the whole report (all collections together), not only within ea…

What: Ids must be unique across the whole report (all collections together), not only within each list · Why: one id must always select exactly one entity in the UI and error messages · Where: packages/analysis-contracts/src/integrity.ts (rule `duplicate-id`). <!-- id: 2026-12-02T01:36:32.996Z-2 -->

## Three validation rules were added beyond the letter of spec §8.1: a confirmed finding mus…

What: Three validation rules were added beyond the letter of spec §8.1: a confirmed finding must cite evidence, event sequence numbers can't repeat within a run, and evidence paths must be relative and normalized · Why: reinforce the evidence-first principle and the §10.3 security guidance · Where: packages/analysis-contracts/src/integrity.ts (`confirmed-without-evidence`, `duplicate-event-sequence`, `invalid-evidence-path`). <!-- id: 2026-12-02T01:36:32.996Z-3 -->

## Three scaffold Work Orders cannot satisfy their delivery requirement

What: `b261c620`, `351d1db4` and `6ea9b2e2` each require their delivery to appear as commits on top of the baseline, and all of their output is inside the baseline commit `78398ff`; the audit never rewrote history or manufactured commits to satisfy them, and records the gap on every row instead · Why: a faked delivery record is worse than an honest gap, and closing it was a board decision, not code · Where: scripts/audit/types.ts (`BASELINE_DELIVERY`), docs/completion-audit.md · Learned: the decision went in favour of accepting `78398ff` on 2026-12-02 — see [[the-baseline-delivery-items-are-waived-not-passed]]; `1e032e0e` carries no such requirement, which is the only reason it reads plain `complete`.

## The page `h1` lives in the banner, not on the change-request title

What: the banner carries the page heading ("Atlas / Investigations") and the change-request title is an `h2`, a sibling of the left rail's sections and the timeline; the outline is one `h1` followed by six `h2`s with no skipped level · Why: the rail precedes the centre panel in the DOM, so a title-as-`h1` arrived after four section headings and a screen-reader user navigating by heading met the sub-headings first. The alternative — reordering the DOM so the centre panel comes first and restoring the visual arrangement with CSS `order` — was rejected because it desynchronizes visual order from focus order, trading a minor outline problem for a WCAG 2.4.3 failure · Where: apps/atlas-web/components/header.tsx, components/center-panel.tsx (`Summary`), apps/atlas-web/test/workspace-ui.test.tsx (`document outline`) · Learned: do not "fix" this by reordering the grid items; the outline is asserted in every run state, including idle and invalid-report.

## Layout is asserted by resolving the rendered class names, not by a headless browser

What: `apps/atlas-web/test/viewport-fit.test.tsx` checks the spec §6.3 layout at 1440×900 by reading the responsive Tailwind classes the components actually render and resolving them at a width (`apps/atlas-web/lib/viewport.ts`), instead of driving a real browser · Why: Tailwind needs the class strings literal to emit the CSS, so the widths cannot live in shared constants — reading them back is the only way to assert the grid without duplicating a number. A Playwright-style check was rejected because the browser download it needs is an external network dependency, which `1e032e0e`'s own constraints forbid · Where: apps/atlas-web/lib/viewport.ts, apps/atlas-web/test/viewport-fit.test.tsx, docs/completion-audit.md · Learned: the model was validated against the real thing — at 1440 the browser computes `252px 844px 344px`, the same 844 the resolver derives, and at 1000 it switches to `220px 780px` with the inspector `position: fixed`, as the resolver predicts.

## The layout test asserts the width budget, never the exact column widths

What: the 1440×900 test asserts structure and budget — three columns with the flexible one in the middle, the fixed pair summing below the viewport, the centre panel wider than either side — and never pins 252 or 344 · Why: pinning the design values would make it a change detector that fails on a harmless 8px tweak while still passing anything that happens to match; the budget form fails only when the layout genuinely stops fitting · Where: apps/atlas-web/test/viewport-fit.test.tsx · Learned: proven both ways — widening the rail to 1200px fails with "expected 1544 to be less than 1440", moving it to 260px passes.

## The baseline-delivery items are waived, not passed

What: the six delivery items of `b261c620`, `351d1db4` and `6ea9b2e2` carry the verdict `accepted` — a fourth verdict beside `met`, `not_met` and `not_verifiable` — and their Work Orders read `complete (accepted)`, never plain `complete` · Why: the repository owner accepted `78398ff` as the delivery of record on 2026-12-02 (follow-up F-01), but the requirement as worded is still unsatisfied and no commit was manufactured to hide that; recording the decision as a pass would have erased the difference between an item carried by evidence and one carried by a decision · Where: scripts/audit/types.ts (`BASELINE_DELIVERY`, `Verdict`), scripts/check-audit.ts (`workOrderVerdict`), docs/completion-audit.md · Learned: a waiver must outrank nothing — `not_met` and `not_verifiable` both beat `accepted` in `workOrderVerdict`, so one real failure still turns a Work Order `incomplete`, and `scripts/test/audit.test.ts` asserts exactly that.

## The contract fixtures stay illustrative, and never point at the demo target

What: `packages/analysis-contracts/fixtures/valid/*.json` keep invented paths (`example-service/…`) and request ids of their own (`CONTRACT-EXAMPLE-1`, `-2`) rather than being re-pointed at real files in `demo-target` — follow-up F-07, decided 2026-12-02 · Why: `analysis-contracts` is the lower layer and `demo-target`/`demo-fixtures` sit above it; pointing the contract's fixtures at the demo tree would invert the dependency and stop the contract package from being testable on its own, which `1e032e0e` AC1 (install, test, typecheck, lint from a fresh clone) relies on · Where: packages/analysis-contracts/fixtures/valid/, docs/completion-audit.md ("Where a report may live") · Learned: the decision only became safe once the boundary was enforced — see [[a-report-shaped-file-lives-in-one-of-two-places-and-the-place-is-its-meaning]].
