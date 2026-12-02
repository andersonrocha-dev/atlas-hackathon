> **SYNTHETIC — fictional demo content.** Everything verified below concerns the Atlas hackathon
> scaffold and its invented Pharmacy Operations Portal. No real architecture, policy or operations.

# QA report — Atlas scaffold verification (WO-E551AA)

Verification of the four scaffold Work Orders against the repository as it stands at the baseline
commit `78398ff`, plus the evidence reconciliation this Work Order authorises.

## Verdict per Work Order

| Work Order | Subject | Items met | Verdict |
| --- | --- | --- | --- |
| 1e032e0e | Workspace and shared investigation report contract | 16 / 16 | **complete** |
| b261c620 | Business rules, tickets, dataset | 16 / 18 | **incomplete** |
| 351d1db4 | Seeded Portal code and tests | 19 / 21 | **incomplete** |
| 6ea9b2e2 | Workspace UI shell | 19 / 22 | **incomplete** |

The three incomplete verdicts fail on **one thing only, and the same thing in each**: the
requirement that their delivery show up as commits on top of the baseline commit. Their output was
written before the repository existed and arrived inside `78398ff`, so no such commit exists and
none can be created honestly. Nothing in their substance is missing. `1e032e0e` carries no such
requirement, which is why it reads complete.

`6ea9b2e2` also has one criterion recorded **not verifiable**: that at 1440×900 the graph, tabs,
inspector and timeline are visible without horizontal scrolling. Observed by hand and it held, but
no automated check asserts it.

Requirement by requirement, with every citation, in [docs/completion-audit.md](completion-audit.md).
That audit is executable: `pnpm check:audit` re-evaluates it against the working tree.

## What passed

| Check | Result |
| --- | --- |
| `pnpm test` | 275 tests in 21 files, all passing |
| `pnpm typecheck` | clean across all five packages |
| `pnpm lint` | clean |
| `pnpm check:manifest` | 41 architecture-manifest entries resolve |
| `pnpm check:evidence` | 16 evidence entries match the fixture root exactly |
| `pnpm check:ids` | every rule, ticket, acceptance-criterion and dataset reference resolves |
| `pnpm check:hygiene` | 146 files clean: no credentials, personal or clinical data, no CVS branding |
| `pnpm check:audit` | 70 of 77 Work Order items met; every `met` cites its evidence |

### Checks added by this Work Order

| Script | Guards | Proof it has teeth |
| --- | --- | --- |
| `scripts/check-evidence.ts` | every `Evidence` entry resolves to a real file and its excerpt is exactly those lines | `scripts/test/evidence.test.ts` (18 tests): a tampered excerpt, a wrong path, an out-of-range anchor and a symlink escape each fail the check |
| `scripts/check-ids.ts` | cross-artifact ID integrity between rules, tickets, acceptance criteria, scenarios, dataset and the report | `scripts/test/ids.test.ts` (19 tests): a ticket citing `BR-99` fails; so does a report whose criteria diverge from its ticket |
| `scripts/check-hygiene.ts` | repository-wide scan for credentials, personal/clinical data, and any naming of CVS that is not a disclaimer | `scripts/test/hygiene.test.ts` (15 tests): planted key shapes, addresses and un-disclaimed branding each fail |
| `scripts/check-audit.ts` | all 77 Work Order requirements and acceptance criteria, each against its citations | `scripts/test/audit.test.ts` (15 tests): hiding the submission policy module turns three requirements `not met` and the Work Order `incomplete`; an item evidenced only by a note can never be `met` |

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

- **Three Work Orders cannot satisfy their delivery requirement.** `b261c620`, `351d1db4` and
  `6ea9b2e2` each require their delivery to appear as commits on top of the baseline. All of their
  output is inside `78398ff`. This is a board-process decision, not code work: accept the baseline
  as the delivery of record, or leave the requirement unmet. Recorded as F-01.
- **`6ea9b2e2` AC8 is not verifiable.** The 1440×900 layout was observed by hand and held, but an
  unasserted observation is not evidence. Recorded as F-05.
- `packages/analysis-contracts/fixtures/valid/minimal-report.json` still uses the retired
  `ac-employee-own` ID scheme and evidence paths that do not exist in `demo-target`. That is
  deliberate — it is a schema fixture, not a sample report — and `check:evidence` only scans
  `packages/demo-fixtures/reports/`. Flagged so it is not mistaken for a second live report.
- `check:evidence --write` refills excerpts from the real files but never guesses a path or a range;
  re-anchoring remains a human judgement.
- `pnpm check:audit` shells out to `pnpm test`, `typecheck` and `lint` for the criteria that cite
  them, so it takes about half a minute. The audit *test* stubs those commands to avoid recursion;
  every file, contains and test citation is still evaluated for real there.
