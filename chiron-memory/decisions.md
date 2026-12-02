# decision

A choice made and the reasoning behind it — the path taken over the alternatives.

## TypeScript is pinned to `~6.0` (6.0.3) even though 7.x is the latest release

What: TypeScript is pinned to `~6.0` (6.0.3) even though 7.x is the latest release · Why: typescript-eslint 8.74 declares peer `typescript >=4.8.4 <6.1.0`, so 7.x breaks lint · Where: root package.json, chiron-memory/gotchas.md · Learned: revisit the pin when typescript-eslint supports TS 7. <!-- id: 2026-12-02T01:36:32.996Z-0 -->

## `GraphEdge.relation` is a fixed enum of the eight spec §7.2 relations instead of a free s…

What: `GraphEdge.relation` is a fixed enum of the eight spec §7.2 relations instead of a free string · Why: path-orientation (impact direction) can't be validated without a known relation set; deviation from the spec's §8 type · Where: packages/analysis-contracts/src/schemas.ts, src/relations.ts · Learned: adding a relation means editing the enum list and the direction/propagation table in one place. <!-- id: 2026-12-02T01:36:32.996Z-1 -->

## The project runs locally only (hackathon); it is not committed or pushed and has no PRs,…

What: The project runs locally only (hackathon); it is not committed or pushed and has no PRs, so don't suggest commits, pushes, PRs or git setup · Why: stated by the user; the dir isn't a git repo · Where: saved in the project memory note local-only-hackathon.md. <!-- id: 2026-12-02T01:36:32.996Z-14 -->

## Ids must be unique across the whole report (all collections together), not only within ea…

What: Ids must be unique across the whole report (all collections together), not only within each list · Why: one id must always select exactly one entity in the UI and error messages · Where: packages/analysis-contracts/src/integrity.ts (rule `duplicate-id`). <!-- id: 2026-12-02T01:36:32.996Z-2 -->

## Three validation rules were added beyond the letter of spec §8.1: a confirmed finding mus…

What: Three validation rules were added beyond the letter of spec §8.1: a confirmed finding must cite evidence, event sequence numbers can't repeat within a run, and evidence paths must be relative and normalized · Why: reinforce the evidence-first principle and the §10.3 security guidance · Where: packages/analysis-contracts/src/integrity.ts (`confirmed-without-evidence`, `duplicate-event-sequence`, `invalid-evidence-path`). <!-- id: 2026-12-02T01:36:32.996Z-3 -->
