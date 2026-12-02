# Atlas — AI Change Impact Analyzer

Atlas is a read-only investigation workspace. It analyzes a proposed change against a fictional
Pharmacy Operations Portal and presents evidence-backed findings, impact paths, test gaps and a
proposed plan. All data is synthetic.

## Workspace layout

```
apps/atlas-web/                 Next.js investigation workspace (UI)
packages/analysis-contracts/    InvestigationReport contract: Zod schemas, types, validator, fixtures
demo-target/                    Fictional Pharmacy Operations Portal: the read-only baseline Atlas analyzes
scripts/                        Workspace checks (check-demo-manifest.ts) and baseline verification tests
docs/implementation-decisions.md
```

More packages (`analysis-core`, `chiron-adapter`, `demo-fixtures`) are added by later work. See `docs/implementation-decisions.md`.

## Getting started

Prerequisites: Node.js 20 or newer (`.nvmrc` pins 24) and pnpm 12 (`corepack enable` picks up the
version from `packageManager`).

```sh
pnpm install      # install every workspace package
pnpm dev          # run atlas-web at http://localhost:3000
pnpm test         # run all Vitest suites once (pnpm test:watch to watch)
pnpm typecheck    # type-check every package
pnpm lint         # ESLint across the workspace
pnpm build        # production build of the apps
pnpm check:manifest  # verify demo-target/atlas-manifest.json resolves to real files and symbols
pnpm check:evidence  # verify report evidence against the seeded code (--write re-stamps and refills)
pnpm check:ids       # verify rule, ticket, acceptance-criterion and dataset references all resolve
pnpm check:hygiene   # scan the repository for credentials, personal/clinical data and undisclaimed branding
pnpm check:audit     # re-evaluate the four scaffold Work Orders against the repository (--markdown for tables)
```

`input.repositoryRevision` is a content hash of the fixture root, `demo-target@<12 hex>`, and every
evidence entry carries it. Editing anything under `demo-target/` changes that hash, so
`pnpm check:evidence` then reports `stale-revision` until the reports are re-stamped:

```sh
pnpm check:evidence --write   # re-stamp the revision, refill excerpts that still resolve
```

Review the diff before committing: re-stamping is mechanical, but a changed excerpt means the code
moved and the evidence may need re-anchoring by hand.

## The investigation report contract

Every report that Atlas renders conforms to `InvestigationReport` from `@atlas/analysis-contracts`.
That covers mocked, replayed, local and CHIRON-produced reports alike. Validate a report before
using it:

```ts
import { validateReport, formatIssues } from '@atlas/analysis-contracts';

const result = validateReport(untrustedJson);
if (result.ok) {
  render(result.report); // fully typed InvestigationReport
} else {
  console.error(formatIssues(result.issues));
  // [unknown-reference] finding "f-submission-policy".nodeIds[1]: references node "n-x", which does not exist in the report
}
```

`assertValidReport(input)` does the same but throws an `InvalidReportError`.

Validation runs in two layers:

1. **Schema.** This layer checks the shape, the enum values and the line numbers. Unknown keys are
   rejected rather than dropped.
2. **Integrity** (spec §8.1). Each issue carries a stable `rule` code, the offending `entityType`
   and `entityId`, and the field. The rules are:

| Rule | What it rejects |
| --- | --- |
| `duplicate-id` | An id used twice anywhere in the report. Ids are unique across all collections. |
| `unknown-reference` | A reference to a node, edge, evidence item, finding, test, plan step or acceptance criterion that doesn't exist, or a mismatched `runId`. |
| `invalid-line-range` | `startLine` greater than `endLine`. |
| `invalid-evidence-path` | An absolute evidence path, or one that isn't normalized (contains `..`). |
| `path-discontinuity` | An impact-path edge that doesn't join its neighbouring nodes. |
| `path-orientation` | An impact-path edge walked against its relation's propagation direction (`src/relations.ts`). |
| `plan-cycle` | Cyclic plan dependencies. The full cycle is named. |
| `mode-provenance` | A replay without `originalMode`, or `originalMode` on a non-replay. A synthetic fixture can never be labelled live. |
| `confirmed-without-evidence` | A `confirmed` finding with no evidence. |
| `duplicate-event-sequence` | Two run events with the same sequence number. |

Contract fixtures live in `packages/analysis-contracts/fixtures/`. They are importable as
`@atlas/analysis-contracts/fixtures`:

- `minimalReport` is a small, valid synthetic replay that exercises every collection.
- `failedEmptyReport` is a valid failed run with no entities. The UI uses it for its failure state.
- `invalidReportCases` holds named single-mutation cases, each with the rule and entity it must
  trigger.
