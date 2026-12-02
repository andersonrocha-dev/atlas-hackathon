> **SYNTHETIC — fictional demo content.** Everything verified below concerns the Atlas hackathon
> scaffold and its invented Pharmacy Operations Portal. No real architecture, policy or operations.

# QA report — Atlas scaffold verification (WO-E551AA)

Verification of the four scaffold Work Orders against the repository as it stands at the baseline
commit `78398ff`, plus the evidence reconciliation this Work Order authorises.

## Verdict per Work Order

| Work Order | Subject | Items met | Verdict |
| --- | --- | --- | --- |
| 1e032e0e | Workspace and shared investigation report contract | 16 / 16 | **complete** |
| b261c620 | Business rules, tickets, dataset | 16 / 18 + 2 accepted | **complete (accepted)** |
| 351d1db4 | Seeded Portal code and tests | 19 / 21 + 2 accepted | **complete (accepted)** |
| 6ea9b2e2 | Workspace UI shell | 20 / 22 + 2 accepted | **complete (accepted)** |

`pnpm check:audit` reports **0 not met, 0 not verifiable, 6 accepted as waived**. Every item cites a
path, a test, a command or a commit, except the six covered by the baseline-delivery waiver.

Three Work Orders read **complete (accepted)** rather than plain complete. Their delivery
requirement — that their work appear as commits on top of the baseline — is not satisfied as worded
and cannot be: their output arrived inside `78398ff` itself. On 2026-12-02 the repository owner
accepted `78398ff` as the delivery of record for them, closing F-01. That is a waiver, not a pass:
the six rows still state that the requirement is unsatisfied, no commit was manufactured to make it
look otherwise, and one real failure anywhere would still turn a Work Order back to `incomplete`.
`1e032e0e` carries no such requirement, which is why it reads plain complete.

The 1440×900 criterion, which the first pass of this audit recorded as **not verifiable**, is now
asserted by `apps/atlas-web/test/viewport-fit.test.tsx` and agrees with the browser.

Requirement by requirement, with every citation, in [docs/completion-audit.md](completion-audit.md).
That audit is executable: `pnpm check:audit` re-evaluates it against the working tree.

## What passed

| Check | Result |
| --- | --- |
| `pnpm test` | 315 tests in 23 files, all passing |
| `pnpm typecheck` | clean across all five packages |
| `pnpm lint` | clean |
| `pnpm check:manifest` | 41 architecture-manifest entries resolve |
| `pnpm check:evidence` | 16 evidence entries match the fixture root exactly |
| `pnpm check:ids` | every rule, ticket, acceptance-criterion and dataset reference resolves |
| `pnpm check:hygiene` | 148 files clean: no credentials, personal or clinical data, no CVS branding |
| `pnpm check:audit` | 70 of 77 Work Order items met; every `met` cites its evidence |

### Checks added by this Work Order

| Script | Guards | Proof it has teeth |
| --- | --- | --- |
| `scripts/check-evidence.ts` | every `Evidence` entry resolves to a real file and its excerpt is exactly those lines; and every report-shaped file in the repository sits in one of the two scopes, the contract fixtures resolving to nothing real | `scripts/test/evidence.test.ts` (33 tests): a tampered excerpt, a wrong path, an out-of-range anchor and a symlink escape each fail the check; so does a report dropped outside both scopes, and a contract fixture pointed at a file that exists |
| `scripts/check-ids.ts` | cross-artifact ID integrity between rules, tickets, acceptance criteria, scenarios, dataset and the report | `scripts/test/ids.test.ts` (22 tests): a ticket citing `BR-99` fails; so does a report whose criteria diverge from its ticket, and a contract fixture that borrows a real ticket's id |
| `scripts/check-hygiene.ts` | repository-wide scan for credentials, personal/clinical data, and any naming of CVS that is not a disclaimer | `scripts/test/hygiene.test.ts` (15 tests): planted key shapes, addresses and un-disclaimed branding each fail |
| `scripts/check-audit.ts` | all 77 Work Order requirements and acceptance criteria, each against its citations | `scripts/test/audit.test.ts` (18 tests): hiding the submission policy module turns three requirements `not met` and the Work Order `incomplete`; an item evidenced only by a note can never be `met`; an accepted waiver never reads `met` and never outranks a failure |

### UI and replay suites added

- `apps/atlas-web/test/workspace-ui.test.tsx` (28 tests) drives the rendered DOM through the spec
  §10.2 items that apply to P0: replay start to completion, evidence opened from a graph node, the
  disposition filter with coherent counts, the behavior matrix, the failure and invalid-report
  states, the visible run-mode label and keyboard access.
  **Verified against its acceptance criterion:** emptying `MODE_LABEL.replay` makes the suite fail;
  restoring `'Recorded replay'` makes it pass.
- `apps/atlas-web/test/replay-determinism.test.tsx` (9 tests): two runs produce identical ordered
  event lists and identical reveal frames, and the running workspace renders the same timeline the
  second time and when skipped rather than played.
- `apps/atlas-web/test/viewport-fit.test.tsx` (14 tests) asserts the §6.3 layout at 1440×900 by
  resolving the components' own responsive class names at a width, so the test reads the grid from
  the same strings the browser does instead of a copy of its numbers.
  **Verified against its acceptance criterion:** widening the left rail to 1200px fails it with
  "expected 1544 to be less than 1440"; raising the inspector breakpoint above 1440 fails it;
  dropping `min-w-0` from the timeline fails it; moving the rail from 252px to 260px does not.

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

| ID | Severity | Summary | Status |
| --- | --- | --- | --- |
| QA-01 | Medium | The impact graph did not re-fit after a window resize; the pane could look empty | **fixed** |
| QA-02 | Low | The inspector drawer could not be dismissed with `Escape` | **fixed** |
| QA-03 | Low | The page's `h1` was preceded by four `h2`s | **fixed** |
| QA-04 | Low | The UI showed the repository revision as `synthetic-rev-2841-provisional` | **fixed** |

### QA-01 — The impact graph did not re-fit after a window resize — **fixed**

**Severity:** medium. The graph is the centrepiece of the demo, and a presenter who changed window
size mid-demo saw an apparently empty graph.

**Was reproducible as:**
1. `PORT=3123 pnpm dev`, open `http://localhost:3123` at 1440×900.
2. Click **Analyze change** and let the replay finish. The graph shows all 15 nodes in six lanes.
3. Resize the window (for example to 1100×760).
4. The lane headers remained, but the nodes were pushed outside the visible area; the summary still
   read *Modules in view 15*. Clicking **Reset** restored it.

**Cause:** React Flow's `fitView` prop fits only on the first render. Nothing re-fitted on resize;
only the manual **Reset** button called `flow.fitView(...)`.

**Fix:** `apps/atlas-web/lib/fit-on-resize.ts` observes the graph container and re-fits on every
size change after the first observation, ignoring repeats and a collapsed container.
`ImpactMap` wires it to `useReactFlow().fitView`.

**Verified:** `apps/atlas-web/test/fit-on-resize.test.tsx` (7 tests) drives a controllable
`ResizeObserver` and asserts no fit on the first observation, one fit per subsequent change, and
none after unmount. Re-checked in the browser: resizing 1440×900 → 1100×760 → 820×620 left all 21
node elements fully inside the container with none hidden, the viewport transform recomputed each
time (scale 0.395 then 0.301), and **Reset** no longer needed.

### QA-02 — The inspector drawer could not be dismissed with `Escape` — **fixed**

**Severity:** low. Below 1100px the inspector becomes a `position: fixed` drawer overlaying the
centre panel. The repository had no `Escape` handler anywhere — the only `onKeyDown` was the
tablist's arrow navigation — so a keyboard user had to tab to **Hide** or **Clear** to dismiss it.

**Was reproducible as:** narrow the window below 1100px, run a replay, select a graph node so the
drawer opens, press `Escape`. Nothing happened.

**Fix:** `Escape` now clears the selection, which closes the drawer at narrow widths and empties the
inspector at wide ones (`apps/atlas-web/components/workspace.tsx`). The listener is only attached
while something is selected, so `Escape` is left alone otherwise. The open drawer's **Hide** button
also gained the `aria-controls="inspector-panel"` its collapsed counterpart already had.

**Verified:** four tests in `apps/atlas-web/test/workspace-ui.test.tsx` — the selection clears, the
run is untouched, `Escape` with nothing selected is a no-op, and the Hide button names the panel it
controls. Re-checked in the browser at 1000px: the drawer opened on the node, `Escape` closed it and
the graph returned to full width.

### QA-03 — The page's `h1` was preceded by four `h2`s — **fixed**

**Severity:** low. In DOM order the headings were *Work orders*, *Selected ticket*, *Run history*,
*State fixtures* (all `h2`, from the left rail), then the `h1` carrying the change-request title,
then *Timeline*. A screen-reader user navigating by heading met four section headings before the
page's own.

**Fix:** the banner now carries the page `h1` ("Atlas / Investigations"), which comes first in the
document, and the change-request title became an `h2` — a sibling of the rail's sections and the
timeline, which is what they are. The outline is now `h1` followed by six `h2`s, with one `h1` and
no skipped level, in every run state.

**Rejected alternative:** reordering the DOM so the centre panel precedes the rail, with CSS
`order` restoring the visual arrangement. That desynchronizes visual order from focus order and
would trade this minor issue for a WCAG 2.4.3 failure.

**Verified:** five tests in `apps/atlas-web/test/workspace-ui.test.tsx` assert the first heading is
level one, that there is exactly one `h1`, that no level is skipped, that the outline holds in the
idle and invalid-report states, and that the change request is still named in a heading. Re-checked
in the browser: `h1 Atlas / Investigations` then six `h2`s, no skips, layout unchanged.

### QA-04 — The UI showed a revision labelled `provisional` — **fixed**

**Severity:** low, cosmetic but demo-facing. The left rail rendered
`Revision synthetic-rev-2841-provisional`. The placeholder was honest while the excerpts were
unverified; once they were anchored to real code it undersold them, and nothing tied the report to
the state of the code it was anchored against.

**Fix:** `input.repositoryRevision` is now a content hash of the fixture root —
`demo-target@<12 hex of sha256>` over every file's path and bytes, in sorted path order — and every
evidence entry carries it. `check:evidence` verifies both: `stale-revision` when the stored hash no
longer matches the fixture root, `revision-mismatch` when an entry disagrees with its report. This
is what spec §8.1 means by checking "source excerpts against the stored revision", and the contract
package explicitly leaves it to the analysis layer (`integrity.ts` is pure and has no file access).

`check:evidence --write` re-stamps a stale revision by rewriting only the revision strings, so the
file keeps its formatting.

**Verified:** eight tests in `scripts/test/evidence.test.ts` cover the hash (stable for the same
content, changes on an edit, on an added or removed file, and when the same content moves to another
path) and the two new issue codes. End to end: appending a comment to
`demo-target/services/notification-service/routeNotification.ts` moved the hash from
`demo-target@1d0e4b1f1312` to `demo-target@9a1841ba99fb` and the check failed naming both;
reverting restored it. The UI now reads `Revision demo-target@1d0e4b1f1312`.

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
`Escape` dismisses the inspector drawer (QA-02, fixed) and the document outline opens with the page
heading (QA-03, fixed). No accessibility defect remains open.

At 375px the layout stacks vertically with no horizontal overflow and every control reachable.
No console errors were logged during any run.

## Known issues and limitations

- **Three Work Orders cannot satisfy their delivery requirement, and are waived.** `b261c620`,
  `351d1db4` and `6ea9b2e2` each require their delivery to appear as commits on top of the
  baseline; all of their output is inside `78398ff`. Decided 2026-12-02 (F-01): `78398ff` is the
  delivery of record. The six items read `accepted`, which reports apart from `met` everywhere and
  cannot mask a failure. The underlying fact is unchanged and still stated on every row.
- **The layout assertion does not rasterize.** `viewport-fit.test.tsx` resolves the rendered class
  names at a width; it catches a rail that no longer fits, a breakpoint raised past 1440 or a
  flexible region that lost `min-w-0`, but not content overflowing *inside* a column. React Flow
  also draws no nodes under jsdom, because it places them from a measured container. Both were
  checked in the browser instead, at 1440×900, and both held: 21 nodes drawn, `scrollWidth` equal
  to `clientWidth`. A browser-driven check would close the gap and was rejected for now — the
  browser download it needs is an external network dependency, which `1e032e0e` forbids.
- The contract package's fixtures are schema fixtures, not sample reports, and that is now
  enforced rather than assumed. They carry request ids of their own (`CONTRACT-EXAMPLE-1`, `-2`)
  and evidence paths that resolve to nothing in `demo-target`; `check:evidence` fails if one ever
  resolves, and `check:ids` fails if one claims a real ticket id. Decided under F-07.
- `check:evidence --write` refills excerpts from the real files but never guesses a path or a range;
  re-anchoring remains a human judgement.
- `pnpm check:audit` shells out to `pnpm test`, `typecheck` and `lint` for the criteria that cite
  them, so it takes about half a minute. The audit *test* stubs those commands to avoid recursion;
  every file, contains and test citation is still evaluated for real there.
