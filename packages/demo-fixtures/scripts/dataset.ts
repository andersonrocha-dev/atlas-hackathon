/**
 * Writes or checks the committed SYNTHETIC dataset snapshot.
 *
 *   pnpm --filter @atlas/demo-fixtures generate   # rewrite data/dataset.json
 *   pnpm --filter @atlas/demo-fixtures check      # fail if the snapshot is stale
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { buildDataset, serializeDataset } from '../src/dataset';

export const DATASET_PATH = fileURLToPath(new URL('../data/dataset.json', import.meta.url));

const mode = process.argv[2];
const expected = serializeDataset(buildDataset());

if (mode === 'write') {
  writeFileSync(DATASET_PATH, expected);
  console.log(`wrote ${DATASET_PATH}`);
} else if (mode === 'check') {
  let actual = '';
  try {
    actual = readFileSync(DATASET_PATH, 'utf8');
  } catch {
    // missing file is reported below
  }
  if (actual !== expected) {
    console.error(`${DATASET_PATH} is out of date. Run: pnpm --filter @atlas/demo-fixtures generate`);
    process.exit(1);
  }
  console.log('dataset snapshot is up to date');
} else {
  console.error('usage: tsx scripts/dataset.ts <write|check>');
  process.exit(2);
}
