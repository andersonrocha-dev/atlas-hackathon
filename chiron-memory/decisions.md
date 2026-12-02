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

## Three scaffold Work Orders stay `incomplete` on their delivery requirement, by design

What: `b261c620`, `351d1db4` and `6ea9b2e2` each require their delivery to appear as commits on top of the baseline, and all of their output is inside the baseline commit `78398ff`; the audit records them `not met` permanently rather than rewriting history or manufacturing commits to satisfy them · Why: a faked delivery record is worse than an honest gap, and the fix is a board decision (accept `78398ff` as the delivery of record), not code · Where: scripts/audit/work-orders.ts (`BASELINE_DELIVERY`), docs/completion-audit.md follow-up F-01 · Learned: `1e032e0e` carries no such requirement, which is the only reason it reads `complete` — the three others are substantively finished.

## The page `h1` lives in the banner, not on the change-request title

What: the banner carries the page heading ("Atlas / Investigations") and the change-request title is an `h2`, a sibling of the left rail's sections and the timeline; the outline is one `h1` followed by six `h2`s with no skipped level · Why: the rail precedes the centre panel in the DOM, so a title-as-`h1` arrived after four section headings and a screen-reader user navigating by heading met the sub-headings first. The alternative — reordering the DOM so the centre panel comes first and restoring the visual arrangement with CSS `order` — was rejected because it desynchronizes visual order from focus order, trading a minor outline problem for a WCAG 2.4.3 failure · Where: apps/atlas-web/components/header.tsx, components/center-panel.tsx (`Summary`), apps/atlas-web/test/workspace-ui.test.tsx (`document outline`) · Learned: do not "fix" this by reordering the grid items; the outline is asserted in every run state, including idle and invalid-report.
