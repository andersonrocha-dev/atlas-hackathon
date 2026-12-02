> **SYNTHETIC — fictional demo content.** This package does not describe CVS systems, people, pharmacies or
> policy, and holds no personal or health data.

# @atlas/demo-fixtures

Scenario fixtures for the fictional Pharmacy Operations Portal analyzed by Atlas.

| Path | What |
| --- | --- |
| `tickets/CVS-DEMO-*.json` | Machine-readable change tickets. `changeRequest` matches the report contract's `ChangeRequest`. |
| `tickets/CVS-DEMO-*.md` | Human-readable copies. AC IDs and texts must match the JSON (tested). |
| `scenarios/cvs-demo-2841.json` | Baseline-versus-proposed table for CVS-DEMO-2841. The `baseline` of each row is verified by running the demo-target code. |
| `src/dataset/` | Dataset builder: hand-authored entities plus history from a fixed-seed PRNG (`DATASET_SEED`). |
| `data/dataset.json` | Committed snapshot of `buildDataset()`. |

Business rules BR-01..BR-08 live in `demo-target/docs/business-rules.md`. Entity IDs must stay
identical to the demo-target seed. `test/code-seam.test.ts` fails if either side drifts.

```sh
pnpm --filter @atlas/demo-fixtures generate   # rewrite data/dataset.json
pnpm --filter @atlas/demo-fixtures check      # fail if the snapshot is stale
```

The unrelated-region user is not a separate account. U-RADM-SOUTH plays that role for NORTH-DEMO
pharmacies and U-RADM-NORTH for SOUTH-DEMO, so the IDs stay identical to the seeded code.
