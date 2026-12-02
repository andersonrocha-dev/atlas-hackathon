# convention

A rule the codebase follows — naming, patterns, and where things live.

## Contract test fixtures live in packages/analysis-contracts/fixtures (`valid/` for the min…

What: Contract test fixtures live in packages/analysis-contracts/fixtures (`valid/` for the minimal and empty-failed reports, `invalid.ts` with 18 variants each tied to the rule and entity it must trigger, `index.ts`), and tests are in `test/validate.test.ts` · Why: every acceptance criterion needs a test, and the UI and fixtures tracks reuse these fixtures · Where: packages/analysis-contracts/fixtures, packages/analysis-contracts/test. <!-- id: 2026-12-02T01:36:32.996Z-13 -->

## Workspace checks are a script in scripts/ plus a test that proves it fails

What: each cross-artifact check is `scripts/check-<thing>.ts` exporting a pure function that takes the artifacts as data (plus a `load…()` that reads them from disk) and returns typed issues with a code, wired as a `check:<thing>` script in the root package.json, with `scripts/test/<thing>.test.ts` mutating a clone of the real fixtures to prove each issue code fires · Why: a check nobody can see fail is not a check; taking artifacts as data is what lets the test inject a broken fixture without touching the repository · Where: scripts/check-{demo-manifest,evidence,ids,hygiene}.ts and scripts/test/ · Learned: add a new check by copying that shape, and always add the failing case alongside the passing one.
