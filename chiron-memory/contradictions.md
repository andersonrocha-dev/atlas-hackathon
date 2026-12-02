# contradiction

A memory that clashes with newer reality — flagged to be resolved.

## The project IS a git repository and is pushed to GitHub

What: the project is a git repository whose `origin` is andersonrocha-dev/atlas-hackathon; commits, pushes and branches are normal here · Why: supersedes the earlier decision recorded while the scaffold was local-only, which said the directory was not a repository and told future sessions not to suggest git work; the user pushed the whole scaffold as baseline commit `78398ff` · Where: .git/config, [[origin-pushes-through-the-github-taller-ssh-alias]] · Learned: the superseded decision was deleted from decisions.md rather than left standing.

## Evidence excerpts ARE verified against the seeded code

What: the sample report's evidence is checked against real files by `pnpm check:evidence`; the earlier note that excerpts were unverified no longer holds · Why: supersedes the gotcha written while the check did not exist; it was replaced in gotchas.md with the current scope · Where: scripts/check-evidence.ts.

## The impact graph DOES re-fit when the window is resized

What: resizing the window re-fits the graph automatically; the earlier note that it kept its first viewport and needed a manual Reset no longer holds · Why: supersedes the gotcha written when QA-01 was open; fixed by `useFitOnResize`, and the gotcha in gotchas.md was replaced with how the re-fit works · Where: apps/atlas-web/lib/fit-on-resize.ts.

## Escape dismisses the inspector drawer

What: pressing `Escape` clears the selection, which closes the inspector drawer at narrow widths; the QA-02 finding that the repository had no `Escape` handler is resolved · Why: supersedes that defect record; the listener lives in `Workspace` and is attached only while something is selected · Where: apps/atlas-web/components/workspace.tsx.

## The 1440×900 layout is asserted automatically

What: `6ea9b2e2` AC8 is `met`, not `not verifiable`; the earlier note that the layout was observed by hand with no automated check no longer holds · Why: supersedes that record — `apps/atlas-web/test/viewport-fit.test.tsx` asserts it, and the audit now reports 0 not verifiable · Where: apps/atlas-web/test/viewport-fit.test.tsx, docs/completion-audit.md.

## The baseline-delivery requirement is settled, not permanently open

What: the six baseline-delivery items are no longer reported as `not_met`; they are `accepted`, and the three Work Orders read `complete (accepted)`. The earlier record that they are "not met, permanently" and that F-01 is an open decision no longer holds · Why: supersedes it — F-01 was decided on 2026-12-02 in favour of accepting `78398ff` as the delivery of record. The underlying fact is unchanged: no commit on top of the baseline carries those artifacts, and the audit still says so on every one of the six rows · Where: scripts/audit/types.ts (`BASELINE_DELIVERY`), docs/completion-audit.md.
