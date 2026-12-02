import type { Finding } from '@atlas/analysis-contracts';
import { BUCKETS, findingBucket, SEVERITY_ORDER } from '../lib/derive';
import { FilterBar } from './filter-bar';
import { CertaintyTag, DispositionTag, SectionTitle, SeverityTag } from './tags';
import type { PanelProps } from './workspace';

const BUCKET_NOTE: Record<(typeof BUCKETS)[number]['id'], string> = {
  change: 'Code is expected to change for the acceptance criteria to hold.',
  verify: 'No change expected; confirm the behavior still holds.',
  unknown: 'Not enough evidence to decide. Investigate before planning.',
};

function FindingRow({ finding, vm, state, dispatch }: PanelProps & { finding: Finding }) {
  const selected = state.selection?.type === 'finding' && state.selection.id === finding.id;
  const related = !selected && state.selection?.type === 'node' && finding.nodeIds.includes(state.selection.id);
  const labels = finding.nodeIds.map((id) => vm.report?.nodes.find((n) => n.id === id)?.label ?? id);
  return (
    <li>
      <button
        type="button"
        aria-pressed={selected}
        onClick={() => dispatch({ type: 'select', selection: { type: 'finding', id: finding.id } })}
        className={`w-full rounded-md border px-3 py-2 text-left ${
          selected ? 'border-verify bg-verify/10' : related ? 'border-text/40 bg-raised' : 'border-line hover:bg-raised'
        }`}
      >
        <span className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
          <DispositionTag disposition={finding.disposition} />
          <SeverityTag severity={finding.severity} />
          <CertaintyTag certainty={finding.certainty} />
          {related && <span className="text-[11px] text-text">Involves the selected item</span>}
        </span>
        <span className="mt-1 block text-[13px] font-medium text-text">{finding.title}</span>
        <span className="mt-0.5 block text-xs leading-relaxed text-muted">{finding.summary}</span>
        <span className="mt-1 block truncate text-[11px] text-faint">Touches {labels.join(', ')}</span>
      </button>
    </li>
  );
}

export function FindingsView(props: PanelProps) {
  const { vm } = props;
  const sorted = [...vm.visibleFindings].sort(
    (a, b) => SEVERITY_ORDER.indexOf(a.severity) - SEVERITY_ORDER.indexOf(b.severity),
  );
  return (
    <div className="h-full overflow-y-auto px-4 pb-4">
      <div className="sticky top-0 z-10 bg-ink py-2">
        <FilterBar {...props} withSeverity />
      </div>
      {vm.revealedFindings.length === 0 ? (
        <p className="mt-6 text-sm text-muted">
          {vm.status === 'running' ? 'Findings appear once all of their evidence has been recorded.' : 'This report has no findings.'}
        </p>
      ) : sorted.length === 0 ? (
        <p className="mt-6 text-sm text-muted">No findings match these filters.</p>
      ) : (
        <div className="mt-1 grid gap-5">
          {BUCKETS.map((bucket) => {
            const items = sorted.filter((f) => findingBucket(f.disposition) === bucket.id);
            if (items.length === 0) return null;
            return (
              <section key={bucket.id} aria-label={bucket.label} className="space-y-2">
                <div>
                  <SectionTitle count={items.length}>{bucket.label}</SectionTitle>
                  <p className="text-xs text-faint">{BUCKET_NOTE[bucket.id]}</p>
                </div>
                <ul className="grid gap-2 xl:grid-cols-2">
                  {items.map((f) => (
                    <FindingRow key={f.id} finding={f} {...props} />
                  ))}
                </ul>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
