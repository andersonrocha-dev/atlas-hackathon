# convention

A rule the codebase follows — naming, patterns, and where things live.

## Contract test fixtures live in packages/analysis-contracts/fixtures (`valid/` for the min…

What: Contract test fixtures live in packages/analysis-contracts/fixtures (`valid/` for the minimal and empty-failed reports, `invalid.ts` with 18 variants each tied to the rule and entity it must trigger, `index.ts`), and tests are in `test/validate.test.ts` · Why: every acceptance criterion needs a test, and the UI and fixtures tracks reuse these fixtures · Where: packages/analysis-contracts/fixtures, packages/analysis-contracts/test. <!-- id: 2026-12-02T01:36:32.996Z-13 -->
