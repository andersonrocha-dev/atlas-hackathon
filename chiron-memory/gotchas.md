# gotcha

A non-obvious pitfall or trap, learned the hard way.

## TypeScript pinned to 6.0 for typescript-eslint

What: TypeScript is pinned to `~6.0` even though 7.x is the latest release · Why: typescript-eslint 8.x declares the peer range `typescript <6.1.0`, so installing the latest TypeScript breaks `pnpm lint` · Where: package.json (root devDependencies), docs/implementation-decisions.md · Learned: check typescript-eslint's peer range before bumping TypeScript

## React Flow 13 makes non-selectable, non-draggable nodes ignore the mouse

What: With `elementsSelectable={false}` and `nodesDraggable={false}`, React Flow 13 gives nodes `pointer-events: none`, so the pane receives the click and a `<button>` inside a custom node never fires (it still works from the keyboard). Fix: set `style: { pointerEvents: 'all' }` on each clickable node · Why: React Flow only enables pointer events on nodes it thinks are interactive (selectable, draggable or with `onNodeClick`) · Where: apps/atlas-web/components/graph-view.tsx (impact nodes) · Learned: test graph nodes with a real mouse click, not just keyboard focus; React Flow 13 also has no `colorMode` prop, so theme it through CSS variables in globals.css

## `next dev` auto-generates `apps/atlas-web/AGENTS.md` (Next.js agent rules) and recreates…

What: `next dev` auto-generates `apps/atlas-web/AGENTS.md` (Next.js agent rules) and recreates it if deleted; the root AGENTS.md is left untouched · Why: — · Where: apps/atlas-web/AGENTS.md. <!-- id: 2026-12-02T01:36:32.996Z-10 -->

## The `types` field in the contracts tsconfig must include `node` (with `@types/node`), oth…

What: The `types` field in the contracts tsconfig must include `node` (with `@types/node`), otherwise typecheck fails on Node globals · Why: — · Where: packages/analysis-contracts/tsconfig.json. <!-- id: 2026-12-02T01:36:32.996Z-11 -->

## Evidence excerpts are not verified against real files, and the minimal valid fixture's ev…

What: Evidence excerpts are not verified against real files, and the minimal valid fixture's evidence paths are illustrative and don't exist in demo-target · Why: it needs file access, so it belongs to the analysis package or scripts/validate-fixtures.ts · Where: packages/analysis-contracts/fixtures. <!-- id: 2026-12-02T01:36:32.996Z-12 -->

## ESLint uses only typescript-eslint rules (with .tsx covered); there is no Next.js or Reac…

What: ESLint uses only typescript-eslint rules (with .tsx covered); there is no Next.js or React-hooks lint preset yet · Why: deliberately minimal in the initial scaffold; a known gap for the UI track · Where: root eslint config. <!-- id: 2026-12-02T01:36:32.996Z-16 -->

## Port 3000 is often taken by another local project, so `next dev` falls back to 3001; set…

What: Port 3000 is often taken by another local project, so `next dev` falls back to 3001; set `PORT=3123 pnpm dev` for a deterministic port · Why: — · Where: apps/atlas-web dev server. <!-- id: 2026-12-02T01:36:32.996Z-18 -->

## The atlas-web typecheck script is `next typegen && tsc --noEmit -p tsconfig.json`

What: The atlas-web typecheck script is `next typegen && tsc --noEmit -p tsconfig.json` · Why: a fresh clone has no `.next` or `next-env.d.ts` route types, so plain `tsc` fails · Where: apps/atlas-web/package.json. <!-- id: 2026-12-02T01:36:32.996Z-9 -->
