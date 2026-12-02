# architecture

How the system is put together — layers, boundaries, and how data flows.

## Report validation has two layers: Zod checks shape (`z.strictObject`), then `checkReportI…

What: Report validation has two layers: Zod checks shape (`z.strictObject`), then `checkReportIntegrity` checks cross-references and emits issues with a rule code, entity type, entity id and field path · Why: errors must be actionable and name the offending entity id and the rule broken · Where: packages/analysis-contracts/src/{schemas,relations,issues,integrity,validate}.ts · Learned: `validateReport()` returns either the typed report or a list of issues; an invalid report is rejected whole (partial reports are not implemented). <!-- id: 2026-12-02T01:36:32.996Z-4 -->

## Run-mode provenance: modes are limited to chiron-live, chiron-artifact, local and replay;…

What: Run-mode provenance: modes are limited to chiron-live, chiron-artifact, local and replay; `originalMode` is required when mode is replay and forbidden otherwise, and may be `synthetic-fixture` · Why: a mocked report must never pass as live · Where: packages/analysis-contracts/src/integrity.ts (rule `mode-provenance`). <!-- id: 2026-12-02T01:36:32.996Z-5 -->

## Internal workspace packages have no build step: they export TypeScript source and the Nex…

What: Internal workspace packages have no build step: they export TypeScript source and the Next app consumes them via `transpilePackages` · Why: simplicity for a local hackathon monorepo · Where: apps/atlas-web/next.config.ts, packages/analysis-contracts/package.json. <!-- id: 2026-12-02T01:36:32.996Z-6 -->

## The pnpm workspace globs cover `apps/*`, `packages/*`, `demo-target` and `scripts` up fro…

What: The pnpm workspace globs cover `apps/*`, `packages/*`, `demo-target` and `scripts` up front, but only `apps/atlas-web` and `packages/analysis-contracts` exist; no empty placeholder packages were created and React Flow is not installed yet · Why: deviation from spec §4.2 layout, avoids empty scaffolding · Where: pnpm-workspace.yaml, docs/implementation-decisions.md · Learned: the UI track adds React Flow with the graph view; the fixtures track creates packages/demo-fixtures, whose CVS-DEMO-2841 report must pass `validateReport`. <!-- id: 2026-12-02T01:36:32.996Z-7 -->
