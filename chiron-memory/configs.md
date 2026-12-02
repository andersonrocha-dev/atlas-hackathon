# config

Setup and configuration — env vars, flags, how to run the project.

## The Atlas spec isn't in the repo; it lives at ~/Downloads/ATLAS_IMPLEMENTATION_SPEC.md (§…

What: The Atlas spec isn't in the repo; it lives at ~/Downloads/ATLAS_IMPLEMENTATION_SPEC.md (§4.2 layout, §7.2 edge semantics, §7.5 modes, §8 types, §8.1 validation, §10.3 security) · Why: — · Learned: read it from there when implementing later tracks. <!-- id: 2026-12-02T01:36:32.996Z-15 -->

## Work-order status can't be moved from the session because the work-order tracker (darkpla…

What: Work-order status can't be moved from the session because the work-order tracker (darkplanner MCP server) failed to connect (CONNECTION_CLOSED); the work order id is 1e032e0e-e226-4827-890f-649fd612d4e4 (from work/1e032e/.chiron-run.json) · Why: — · Learned: to move the work order to in review, the user must retry the darkplanner connection or move it manually. <!-- id: 2026-12-02T01:36:32.996Z-17 -->

## Workspace commands: `pnpm install`, `pnpm dev` (filters to @atlas/web), `pnpm test` (sing…

What: Workspace commands: `pnpm install`, `pnpm dev` (filters to @atlas/web), `pnpm test` (single root Vitest config), `pnpm typecheck` (`pnpm -r typecheck`), `pnpm lint` (`eslint .`), `pnpm build` · Why: one command per task is a work-order requirement · Where: root package.json, vitest.config.ts · Learned: pnpm 12.6, Node 24 (.nvmrc) with engines floor Node 20; Vitest includes `packages/*/test/**/*.test.ts` and `apps/*/test/**/*.test.ts`. <!-- id: 2026-12-02T01:36:32.996Z-8 -->
