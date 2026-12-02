> **SYNTHETIC — fictional demo content.** Everything verified below concerns the Atlas hackathon
> scaffold and its invented Pharmacy Operations Portal. No real architecture, policy or operations.

# QA report — Atlas scaffold verification (WO-E551AA)

Verification of the four scaffold Work Orders against the repository as it stands at the baseline
commit `78398ff`, plus the evidence reconciliation this Work Order authorises.

## Verdict per Work Order

| Work Order | Subject | Verdict |
| --- | --- | --- |
| 1e032e0e | Workspace and shared investigation report contract | **Not verifiable** — its own requirement text was unavailable; the repository evidence for this area is complete (see audit) |
| b261c620 | Business rules, tickets, dataset | **Not verifiable** — same reason; repository evidence complete |
| 351d1db4 | Seeded Portal code and tests | **Not verifiable** — same reason; repository evidence complete |
| 6ea9b2e2 | Workspace UI shell | **Not verifiable** — same reason; repository evidence complete, with one open defect (QA-01) |

These verdicts are **not** a judgement that the work is missing. Every one reads *not verifiable*
for a single reason: the four Work Orders' requirement and acceptance-criteria text could not be
read, so no claim of "meets its requirements" can be evidenced. [docs/completion-audit.md](completion-audit.md)
records what the repository does contain, requirement by requirement, for each area.

## What passed

| Check | Result |
| --- | --- |
| `pnpm test` | 260 tests in 20 files, all passing |
| `pnpm typecheck` | clean across all five packages |
| `pnpm lint` | clean |
| `pnpm check:manifest` | 41 architecture-manifest entries resolve |
| `pnpm check:evidence` | 16 evidence entries match the fixture root exactly |
| `pnpm check:ids` | every rule, ticket, acceptance-criterion and dataset reference resolves |
| `pnpm check:hygiene` | 140 files clean: no credentials, personal or clinical data, no CVS branding |

### Checks added by this Work Order

| Script | Guards | Proof it has teeth |
| --- | --- | --- |
| `scripts/check-evidence.ts` | every `Evidence` entry resolves to a real file and its excerpt is exactly those lines | `scripts/test/evidence.test.ts` (18 tests): a tampered excerpt, a wrong path, an out-of-range anchor and a symlink escape each fail the check |
| `scripts/check-ids.ts` | cross-artifact ID integrity between rules, tickets, acceptance criteria, scenarios, dataset and the report | `scripts/test/ids.test.ts` (19 tests): a ticket citing `BR-99` fails; so does a report whose criteria diverge from its ticket |
| `scripts/check-hygiene.ts` | repository-wide scan for credentials, personal/clinical data, and any naming of CVS that is not a disclaimer | `scripts/test/hygiene.test.ts` (15 tests): planted key shapes, addresses and un-disclaimed branding each fail |

### UI and replay suites added

- `apps/atlas-web/test/workspace-ui.test.tsx` (19 tests) drives the rendered DOM through the spec
  §10.2 items that apply to P0: replay start to completion, evidence opened from a graph node, the
  disposition filter with coherent counts, the behavior matrix, the failure and invalid-report
  states, the visible run-mode label and keyboard access.
  **Verified against its acceptance criterion:** emptying `MODE_LABEL.replay` makes the suite fail;
  restoring `'Recorded replay'` makes it pass.
- `apps/atlas-web/test/replay-determinism.test.tsx` (9 tests): two runs produce identical ordered
  event lists and identical reveal frames, and the running workspace renders the same timeline the
  second time and when skipped rather than played.

## Evidence reconciliation

All 16 evidence entries of `packages/demo-fixtures/reports/cvs-demo-2841.replay.json` were wrong:
they had been authored from the spec §5.1 illustrative snippets before the code existed. Three
pointed at files that do not exist; thirteen pointed at line ranges holding different content.

Every correction re-anchors the entry to the code it is *about*; the excerpt itself is copied
verbatim from the file, never authored. The full before/after list is in the audit.

| Correction | Count |
| --- | --- |
| Path and line range both wrong | 3 (`ev-pharmacy-selector`, `ev-request-editor`, `ev-request-controller`) |
| Line range wrong, path correct | 13 |

`ev-request-controller` pointed at `services/api-gateway/requestController.ts`, a directory that was
never created; the gateway lives at `apps/pharmacy-api-demo/`.

One further inconsistency was corrected: the report embedded its own acceptance-criterion ID scheme
(`ac-employee-own`…) for the same nine criteria the ticket declares as `ac-2841-01`…`ac-2841-09`.
The nine texts matched one to one in the same order, so the report was re-pointed at the ticket's
canonical IDs. `check:ids` now fails if the two ever diverge again.

## Defects found

| ID | Severity | Summary |
| --- | --- | --- |
| QA-01 | Medium | The impact graph does not re-fit after a window resize; the pane can look empty |
| QA-02 | Low | The inspector drawer cannot be dismissed with `Escape` |
| QA-03 | Low | The page's `h1` is preceded by four `h2`s |
| QA-04 | Low | The UI shows the repository revision as `synthetic-rev-2841-provisional` |

### QA-01 — The impact graph does not re-fit after a window resize

**Severity:** medium. The graph is the centrepiece of the demo, and a presenter who changes window
size mid-demo sees an apparently empty graph.

**Steps to reproduce**
1. `PORT=3123 pnpm dev`, open `http://localhost:3123` at 1440×900.
2. Click **Analyze change** and let the replay finish. The graph shows all 15 nodes in six lanes.
3. Resize the window (for example to 1100×760).
4. The lane headers remain, but the nodes are pushed outside the visible area; the summary still
   reads *Modules in view 15*.

**Cause:** `apps/atlas-web/components/graph-view.tsx` passes React Flow's `fitView` prop, which
fits only on the first render. Nothing re-fits on resize; only the manual **Reset** button calls
`flow.fitView(...)` (line 174).

**Workaround:** click **Reset** — it restores the full graph at the new size.

**Not reproducible** on a fresh load at any single size: the defect needs a resize *after* the
first fit.

### QA-02 — The inspector drawer cannot be dismissed with `Escape`

**Severity:** low. Below 1100px the inspector becomes a `position: fixed` drawer overlaying the
centre panel (`inspector.tsx:356`). The repository has no `Escape` handler anywhere — the only
`onKeyDown` is the tablist's arrow navigation (`center-panel.tsx:201`) — so a keyboard user must
tab to **Hide** or **Clear** to dismiss it.

**Steps to reproduce:** narrow the window below 1100px, run a replay, select a graph node so the
drawer opens, press `Escape`. Nothing happens.

**Related, same area:** the collapsed inspector's expand button carries `aria-controls="inspector-panel"`
(`inspector.tsx:322`) but the open drawer's **Hide** button has `aria-expanded` without the matching
`aria-controls` (`inspector.tsx:376`).

### QA-03 — The page's `h1` is preceded by four `h2`s

**Severity:** low. In DOM order the headings are *Work orders*, *Selected ticket*, *Run history*,
*State fixtures* (all `h2`, from the left rail), then the `h1` carrying the change-request title,
then *Timeline*. A screen-reader user navigating by heading meets four sub-headings before the
page's main heading. There is exactly one `h1`, which is correct.

### QA-04 — The UI shows a revision labelled `provisional`

**Severity:** low, cosmetic but demo-facing. The left rail renders
`Revision synthetic-rev-2841-provisional`. The evidence is now anchored to real code, so the
placeholder wording undersells it; the report's `repositoryRevision` is not a content hash of the
fixture root. Left unchanged: changing it is outside this Work Order and belongs with a decision
about whether to record a real content hash (spec §7.1).

## Accessibility review

Automated pass over the completed workspace at 1440×900:

| Check | Result |
| --- | --- |
| Buttons without an accessible name | 0 |
| Images without `alt` | 0 |
| Form controls without a label | 0 |
| Positive `tabindex` | 0 |
| Duplicate landmark names | none |
| Landmarks | 7, each named |
| Tabbable elements | 53 |

Manual observations: tabs implement roving `tabindex` with arrow-key navigation and move focus with
selection; graph nodes are real `<button>`s with descriptive `aria-label`s and are reachable in the
list view as well as the map; dispositions pair a glyph with a text label, so colour is never the
only channel; the behavior matrix marks changed rows with a *Changed* badge, not just a tint.
Defects QA-02 and QA-03 are the exceptions found.

At 375px the layout stacks vertically with no horizontal overflow and every control reachable.
No console errors were logged during any run.

## Known issues and limitations

- **The four scaffold Work Orders could not be read.** They live on the Chiron board; the
  `darkplanner` MCP server fails to connect (`CONNECTION_CLOSED`), and only one id is on disk, in
  `work/1e032e/.chiron-run.json`. Requirement "every requirement and every acceptance criterion is
  listed" is therefore unmet for all four, and no verdict claims otherwise.
- **All work audited sits in the baseline commit `78398ff`.** No Work Order has a commit of its
  own, so no verdict can be attributed to a delivery for a specific Work Order. See the audit.
- `packages/analysis-contracts/fixtures/valid/minimal-report.json` still uses the retired
  `ac-employee-own` ID scheme and evidence paths that do not exist in `demo-target`. That is
  deliberate — it is a schema fixture, not a sample report — and `check:evidence` only scans
  `packages/demo-fixtures/reports/`. Flagged so it is not mistaken for a second live report.
- `check:evidence --write` refills excerpts from the real files but never guesses a path or a range;
  re-anchoring remains a human judgement.
