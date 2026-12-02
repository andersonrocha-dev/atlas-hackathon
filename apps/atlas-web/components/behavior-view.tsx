import type { BehaviorRow } from '@atlas/analysis-contracts';
import { isVerificationRow, outcomeChanged, outcomeOf } from '../lib/derive';
import { SectionTitle } from './tags';
import type { PanelProps } from './workspace';

const SOURCE_TEXT: Record<string, string> = {
  documented: 'documented',
  executed: 'executed',
  reference_policy: 'reference policy',
  acceptance_criteria: 'from acceptance criteria',
};

function reasonOf(text: string): string {
  const at = text.indexOf(' — ');
  return at === -1 ? '' : text.slice(at + 3);
}

function Outcome({ text, source, changed }: { text: string; source: string; changed: boolean }) {
  return (
    <>
      <span className={`block font-medium ${changed ? 'text-review' : 'text-text'}`}>{outcomeOf(text)}</span>
      {reasonOf(text) && <span className="block text-muted">{reasonOf(text)}</span>}
      <span className="block text-[11px] text-faint">{SOURCE_TEXT[source] ?? source.replace(/_/g, ' ')}</span>
    </>
  );
}

function Matrix({ rows, caption, vm }: { rows: BehaviorRow[]; caption: string } & Pick<PanelProps, 'vm'>) {
  const acText = (id: string) => vm.report?.input.request.acceptanceCriteria.findIndex((a) => a.id === id);
  return (
    <table className="w-full table-fixed border-collapse text-left text-xs">
      <caption className="sr-only">{caption}</caption>
      <colgroup>
        <col className="w-[34%]" />
        <col className="w-[27%]" />
        <col className="w-[27%]" />
        <col className="w-[12%]" />
      </colgroup>
      <thead className="text-faint">
        <tr>
          <th scope="col" className="py-1.5 pr-3 font-medium">Scenario</th>
          <th scope="col" className="py-1.5 pr-3 font-medium">Today (baseline)</th>
          <th scope="col" className="py-1.5 pr-3 font-medium">Expected after change</th>
          <th scope="col" className="py-1.5 font-medium">Outcome</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => {
          const changed = outcomeChanged(row);
          return (
            <tr key={row.id} className={`border-t border-line/70 align-top ${changed ? 'bg-review/6' : ''}`}>
              <th scope="row" className={`py-2 pr-3 font-normal text-text ${changed ? 'border-l-2 border-review pl-2' : 'pl-2.5'}`}>
                {row.scenario}
                <span className="mt-0.5 block text-[11px] text-faint">
                  Criteria {row.acceptanceCriteriaIds.map((id) => `AC${(acText(id) ?? -1) + 1}`).join(', ')}
                </span>
              </th>
              <td className="py-2 pr-3">
                <Outcome text={row.baseline} source={row.baselineSource} changed={false} />
              </td>
              <td className="py-2 pr-3">
                <Outcome text={row.proposed} source={row.proposedSource} changed={changed} />
              </td>
              <td className="py-2">
                {changed ? (
                  <span className="rounded border border-review px-1.5 py-px text-[11px] font-semibold text-review">
                    <span aria-hidden="true">△ </span>Changed
                  </span>
                ) : (
                  <span className="text-[11px] text-faint">Same</span>
                )}
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

export function BehaviorView({ vm }: PanelProps) {
  const rows = vm.report?.behavior ?? [];
  const scenarios = rows.filter((r) => !isVerificationRow(r));
  const checks = rows.filter(isVerificationRow);
  const changed = rows.filter(outcomeChanged).length;
  return (
    <div className="h-full space-y-5 overflow-y-auto px-4 py-3">
      <p className="text-xs text-muted">
        {changed} of {rows.length} outcomes change. Baselines are documented behavior of the fixture, and expectations come
        from the acceptance criteria. The target code has not been changed.
      </p>
      <section className="space-y-1.5">
        <SectionTitle count={scenarios.length}>Submission scenarios</SectionTitle>
        <Matrix rows={scenarios} caption="Submission scenarios, baseline versus expected" vm={vm} />
      </section>
      <section className="space-y-1.5">
        <SectionTitle count={checks.length}>Audit, notification and reporting checks</SectionTitle>
        <Matrix rows={checks} caption="Side-effect verification, baseline versus expected" vm={vm} />
      </section>
    </div>
  );
}
