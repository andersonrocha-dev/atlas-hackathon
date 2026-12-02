/** Every produced artifact is labeled synthetic and free of real-world sensitive content. */
import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { buildDataset } from '../src';
import { DOCS_DIR, PACKAGE_ROOT } from './paths';

const docFiles = ['business-rules.md', 'architecture.md', 'api-contracts.md', 'operational-workflows.md', 'known-limitations.md'].map(
  (name) => `${DOCS_DIR}/${name}`,
);
const ticketFiles = readdirSync(`${PACKAGE_ROOT}tickets`).map((name) => `${PACKAGE_ROOT}tickets/${name}`);
const scenarioFiles = readdirSync(`${PACKAGE_ROOT}scenarios`).map((name) => `${PACKAGE_ROOT}scenarios/${name}`);
const allFiles = [...docFiles, ...ticketFiles, ...scenarioFiles, `${PACKAGE_ROOT}data/dataset.json`, `${PACKAGE_ROOT}README.md`];

/** Things that must never appear in synthetic demo content. */
const DENY_LIST: readonly [string, RegExp][] = [
  ['patient data', /\bpatients?\b/i],
  ['prescriptions', /\bprescriptions?\b|\bRx\b/i],
  ['date of birth', /\bDOB\b|date of birth/i],
  ['national identifiers', /\bSSN\b|\bNPI\b|\bDEA\b/],
  ['drug names', /\b(?:atorvastatin|lisinopril|metformin|amoxicillin|oxycodone|hydrocodone|ibuprofen|acetaminophen|insulin|adderall)\b/i],
  ['email addresses', /[\w.+-]+@[\w-]+\.[\w.]+/],
  ['phone numbers', /\(?\b\d{3}\)?[-. ]\d{3}[-. ]\d{4}\b/],
  // Store numbers like "store #1234"; the only CVS mention allowed is the CVS-DEMO- ticket prefix and disclaimers.
  ['store numbers', /store\s*#?\s*\d+/i],
];

describe('synthetic labeling', () => {
  it.each(allFiles.filter((f) => f.endsWith('.md')))('%s starts with the synthetic banner', (file) => {
    expect(readFileSync(file, 'utf8')).toMatch(/^> \*\*SYNTHETIC — fictional demo content\.\*\*/);
  });

  it.each(allFiles.filter((f) => f.endsWith('.json')))('%s is flagged synthetic at the root', (file) => {
    expect((JSON.parse(readFileSync(file, 'utf8')) as { synthetic?: unknown }).synthetic).toBe(true);
  });

  it('flags every dataset entry as synthetic, including timestamps', () => {
    const dataset = buildDataset();
    expect(dataset.syntheticTimestamps).toBe(true);
    const collections = [
      dataset.regions,
      dataset.pharmacies,
      dataset.users,
      dataset.requests,
      dataset.negativeIdentifiers.pharmacies,
      dataset.negativeIdentifiers.requests,
      dataset.auditEvents,
      dataset.notifications,
      dataset.reportingAggregates,
    ];
    for (const entry of collections.flat()) expect(entry.synthetic).toBe(true);
  });
});

describe('no real-world sensitive content', () => {
  it.each(allFiles)('%s passes the deny-list', (file) => {
    const text = readFileSync(file, 'utf8');
    for (const [label, pattern] of DENY_LIST) expect(text, `${label} in ${file}`).not.toMatch(pattern);
  });

  it('mentions CVS only as the CVS-DEMO- ticket prefix or in a not-CVS disclaimer', () => {
    for (const file of allFiles) {
      for (const line of readFileSync(file, 'utf8').split('\n')) {
        const withoutPrefix = line.replace(/CVS-DEMO-/g, '');
        if (/\bCVS\b/.test(withoutPrefix)) expect(withoutPrefix, `${file}: ${line}`).toMatch(/\b(?:not|no)\b[^.]*\bCVS\b|\bCVS\b[^.]*\bnot\b/i);
      }
    }
  });
});
