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

## Evidence excerpts are verified against the real files, but only for the demo-fixtures reports

What: `pnpm check:evidence` verifies that every `Evidence` entry of each report in `packages/demo-fixtures/reports/` resolves to a real file inside `demo-target` and that its excerpt is exactly those lines; `packages/analysis-contracts/fixtures/` is NOT covered and its paths are still illustrative · Why: the contract fixtures exercise the schema, not the seeded code, so anchoring them to real files would couple the contract package to demo-target · Where: scripts/check-evidence.ts, scripts/test/evidence.test.ts · Learned: moving a function in demo-target breaks `check:evidence` until the report is re-anchored — that is the check working, not a false alarm.

## ESLint uses only typescript-eslint rules (with .tsx covered); there is no Next.js or Reac…

What: ESLint uses only typescript-eslint rules (with .tsx covered); there is no Next.js or React-hooks lint preset yet · Why: deliberately minimal in the initial scaffold; a known gap for the UI track · Where: root eslint config. <!-- id: 2026-12-02T01:36:32.996Z-16 -->

## Port 3000 is often taken by another local project, so `next dev` falls back to 3001; set…

What: Port 3000 is often taken by another local project, so `next dev` falls back to 3001; set `PORT=3123 pnpm dev` for a deterministic port · Why: — · Where: apps/atlas-web dev server. <!-- id: 2026-12-02T01:36:32.996Z-18 -->

## The atlas-web typecheck script is `next typegen && tsc --noEmit -p tsconfig.json`

What: The atlas-web typecheck script is `next typegen && tsc --noEmit -p tsconfig.json` · Why: a fresh clone has no `.next` or `next-env.d.ts` route types, so plain `tsc` fails · Where: apps/atlas-web/package.json. <!-- id: 2026-12-02T01:36:32.996Z-9 -->

## DOM tests for atlas-web need three jsdom polyfills and a vitest include that allows .tsx

What: a test that renders the Atlas workspace must declare `// @vitest-environment jsdom` and polyfill `ResizeObserver` (React Flow), `Element.prototype.scrollTo` (the timeline auto-scrolls while a run plays) and `window.matchMedia` (the reduced-motion hook); the root vitest `include` covers `apps/*/test/**/*.test.{ts,tsx}` and the `.tsx` half was added for these suites · Why: jsdom implements none of the three, and without them every render throws before a single assertion runs · Where: vitest.config.ts, apps/atlas-web/test/workspace-ui.test.tsx · Learned: the replay advances one scheduled step per render, so a test must flush `vi.advanceTimersByTime(STEP_MS)` once per event inside its own `act()` — one big jump leaves the run stuck on event 1.

## The bundled report fixtures are exported as `unknown` on purpose

What: `cvsDemo2841Replay` and the state fixtures from `@atlas/demo-fixtures` are typed `unknown`; anything that needs a typed report must pass them through `loadReport()` and handle the `invalid` branch · Why: the app must prove a report validates before trusting it, and a typed export would let a consumer skip that · Where: packages/demo-fixtures/src/replay-reports.ts, apps/atlas-web/lib/load.ts · Learned: in tests, build a `REPORT` once via `loadReport` instead of reaching into the fixture, or typecheck fails with TS18046 even though the tests pass.

## React Flow's `fitView` prop fits once, so the graph re-fits through a resize observer

What: `<ReactFlow fitView>` fits only on the first render; `apps/atlas-web/lib/fit-on-resize.ts` observes the graph container and calls `flow.fitView` on every later size change, skipping the size the observer reports when it starts and ignoring a collapsed container · Why: without it the graph kept its first viewport, so resizing the window pushed the nodes outside the visible area while the summary still counted them as in view (the QA-01 defect) · Where: apps/atlas-web/lib/fit-on-resize.ts, components/graph-view.tsx (`ImpactMap`), apps/atlas-web/test/fit-on-resize.test.tsx · Learned: the hook keeps `fit` in a ref on purpose — re-subscribing on a new closure would make the next report look like the first one again and silently stop re-fitting.

## React Flow draws no nodes under jsdom, so node-level assertions need the list view

What: in jsdom `<ReactFlow>` mounts its pane and its controls (Zoom In/Out/Fit View) but renders zero `.react-flow__node` elements, because it places nodes from a measured container and jsdom measures everything as zero · Why: a test that queries a graph node button by its `aria-label` fails with "unable to find an element", which reads like a regression and is not one · Where: apps/atlas-web/test/viewport-fit.test.tsx, apps/atlas-web/test/workspace-ui.test.tsx · Learned: assert the graph's *content* through the list presentation, which is real DOM, and the graph's *presence* through the canvas and its controls; the nodes themselves are a browser check (21 of them at 1440×900).
