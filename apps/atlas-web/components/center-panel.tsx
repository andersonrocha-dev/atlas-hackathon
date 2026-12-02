import { useRef, type KeyboardEvent } from 'react';
import { DISPOSITION_ORDER, overallRisk } from '../lib/derive';
import type { Tab } from '../lib/workspace-state';
import { BehaviorView } from './behavior-view';
import { FindingsView } from './findings-view';
import { GraphView } from './graph-view';
import { PlanView } from './plan-view';
import { DispositionTag, SeverityTag } from './tags';
import type { PanelProps } from './workspace';

const TABS: readonly { id: Tab; label: string }[] = [
  { id: 'graph', label: 'Impact graph' },
  { id: 'findings', label: 'Findings' },
  { id: 'behavior', label: 'Business behavior' },
  { id: 'plan', label: 'Plan and tests' },
];

function InvalidState({ vm }: Pick<PanelProps, 'vm'>) {
  if (vm.loaded.kind !== 'invalid') return null;
  const issues = vm.loaded.issues;
  const rules = [...new Set(issues.map((i) => i.rule))];
  return (
    <section role="alert" className="m-4 max-w-3xl rounded-md border border-risk/60 bg-risk/8 p-4">
      <h2 className="text-sm font-semibold text-risk">
        <span aria-hidden="true">✕ </span>This report failed validation and was not loaded
      </h2>
      <p className="mt-1 text-xs text-muted">
        Failed {rules.length === 1 ? 'rule' : 'rules'}: <span className="font-mono text-text">{rules.join(', ')}</span>.
        Nothing from it is shown as a result. Fix the report and load it again.
      </p>
      <ul className="mt-3 space-y-1.5">
        {issues.map((issue, i) => (
          <li key={i} className="rounded border border-line bg-ink/60 px-2.5 py-1.5 text-xs">
            <span className="font-mono font-semibold text-risk">{issue.rule}</span>{' '}
            <span className="text-muted">
              {issue.entityType} <span className="font-mono text-text">{issue.entityId}</span>
              {issue.field && <span className="font-mono">.{issue.field}</span>}
            </span>
            <p className="mt-0.5 text-text">{issue.message}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}

function IdleState({ vm, onAnalyze }: Pick<PanelProps, 'vm'> & { onAnalyze: () => void }) {
  const request = vm.report?.input.request;
  return (
    <section className="flex h-full items-center justify-center p-6">
      <div className="max-w-md text-center">
        <h2 className="text-base font-semibold text-text">{request ? `${request.id}: ${request.title}` : 'No work order selected'}</h2>
        <p className="mt-2 text-sm text-muted">
          Replay the recorded investigation to see which parts of the portal this change touches, the evidence behind
          each finding, and what to change and test.
        </p>
        <button
          type="button"
          onClick={onAnalyze}
          className="mt-4 rounded bg-verify px-4 py-1.5 text-sm font-semibold text-ink hover:bg-verify/90"
        >
          Analyze change
        </button>
        <p className="mt-3 text-xs text-faint">Plays a recorded synthetic fixture. Nothing is executed.</p>
      </div>
    </section>
  );
}

function FailedState({ vm }: Pick<PanelProps, 'vm'>) {
  const failedEvent = vm.events.find((e) => e.status === 'failed');
  return (
    <section role="alert" className="m-4 max-w-3xl rounded-md border border-risk/60 bg-risk/8 p-4">
      <h2 className="text-sm font-semibold text-risk">
        <span aria-hidden="true">✕ </span>The run failed before producing findings
      </h2>
      {failedEvent && (
        <p className="mt-1 text-sm text-text">
          Stopped at <span className="font-medium">{failedEvent.stage}</span>: {failedEvent.message}
        </p>
      )}
      <p className="mt-2 text-xs text-muted">
        No impact, findings or plan are shown, because the report contains none. The timeline below lists the stages
        that did finish. Run the analysis again once the cause is fixed.
      </p>
      {vm.report && vm.report.limitations.length > 0 && (
        <ul className="mt-3 list-disc space-y-1 pl-4 text-xs text-muted">
          {vm.report.limitations.map((l) => (
            <li key={l}>{l}</li>
          ))}
        </ul>
      )}
    </section>
  );
}

function PartialBanner({ vm }: Pick<PanelProps, 'vm'>) {
  const report = vm.report;
  if (!report) return null;
  const notes = [...report.validationWarnings, ...report.limitations.slice(-1)];
  return (
    <div role="note" className="border-b border-review/50 bg-review/8 px-4 py-2 text-xs text-review">
      <p className="font-semibold">
        <span aria-hidden="true">◑ </span>Partial result: some parts of the system were not fully analyzed
      </p>
      <ul className="mt-0.5 list-disc pl-4 text-review/90">
        {notes.map((n) => (
          <li key={n}>{n}</li>
        ))}
      </ul>
    </div>
  );
}

function Summary({ vm }: Pick<PanelProps, 'vm'>) {
  const { summary, report } = vm;
  if (!summary || !report) return null;
  const risk = overallRisk(vm.visibleFindings);
  const uncertain = vm.visibleFindings.filter((f) => f.certainty === 'unknown').length;
  const affected = summary.nodes - summary.nodesByDisposition.unaffected;
  return (
    <section aria-label="Analysis summary" className="border-b border-line px-4 py-2.5">
      <h1 className="text-[15px] font-semibold text-text">
        <span className="font-mono text-[13px] font-normal text-faint">{report.input.request.id}</span>{' '}
        {report.input.request.title}
      </h1>
      <dl className="mt-1.5 flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-muted">
        <div className="flex items-baseline gap-1.5">
          <dt>Modules in view</dt>
          <dd className="font-semibold text-text">{summary.nodes}</dd>
          <dd className="text-faint">({affected} affected)</dd>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <dt className="sr-only">By disposition</dt>
          {DISPOSITION_ORDER.filter((d) => summary.nodesByDisposition[d] > 0).map((d) => (
            <dd key={d} className="flex items-center gap-1">
              <DispositionTag disposition={d} compact />
              <span className="text-text">{summary.nodesByDisposition[d]}</span>
            </dd>
          ))}
        </div>
        <div className="flex items-baseline gap-1.5">
          <dt>Findings</dt>
          <dd className="font-semibold text-text">{summary.findings}</dd>
        </div>
        <div className="flex items-baseline gap-1.5">
          <dt>Test gaps</dt>
          <dd className="font-semibold text-text">{summary.testGaps}</dd>
        </div>
        <div className="flex items-baseline gap-1.5">
          <dt>Domains to change</dt>
          <dd className="font-semibold text-text">{summary.changedDomains}</dd>
        </div>
        <div className="flex items-baseline gap-1.5">
          <dt>Risk</dt>
          <dd>{risk ? <SeverityTag severity={risk} /> : <span className="text-faint">none yet</span>}</dd>
        </div>
        {uncertain > 0 && (
          <div className="flex items-baseline gap-1.5">
            <dt>Uncertain</dt>
            <dd className="font-semibold text-text">{uncertain}</dd>
          </div>
        )}
      </dl>
    </section>
  );
}

function Tabs({ state, dispatch, vm }: PanelProps) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const counts: Partial<Record<Tab, number>> = {
    findings: vm.visibleFindings.length,
    behavior: vm.report?.behavior.length,
    plan: vm.report?.plan.length,
  };
  const onKey = (event: KeyboardEvent, index: number) => {
    const delta = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
    if (!delta) return;
    event.preventDefault();
    const next = (index + delta + TABS.length) % TABS.length;
    dispatch({ type: 'tab', tab: TABS[next]!.id });
    refs.current[next]?.focus();
  };
  return (
    <div role="tablist" aria-label="Analysis views" className="flex gap-1 border-b border-line px-3">
      {TABS.map((tab, i) => {
        const selected = state.tab === tab.id;
        return (
          <button
            key={tab.id}
            ref={(el) => {
              refs.current[i] = el;
            }}
            type="button"
            role="tab"
            id={`tab-${tab.id}`}
            aria-selected={selected}
            aria-controls={`panel-${tab.id}`}
            tabIndex={selected ? 0 : -1}
            onClick={() => dispatch({ type: 'tab', tab: tab.id })}
            onKeyDown={(e) => onKey(e, i)}
            className={`-mb-px border-b-2 px-3 py-2 text-[13px] ${
              selected ? 'border-verify font-semibold text-text' : 'border-transparent text-muted hover:text-text'
            }`}
          >
            {tab.label}
            {counts[tab.id] !== undefined && <span className="ml-1.5 text-xs font-normal text-faint">{counts[tab.id]}</span>}
          </button>
        );
      })}
    </div>
  );
}

export function CenterPanel(props: PanelProps & { onAnalyze: () => void }) {
  const { vm, state } = props;
  let body;
  if (vm.status === 'invalid') body = <InvalidState vm={vm} />;
  else if (vm.status === 'idle') body = <IdleState vm={vm} onAnalyze={props.onAnalyze} />;
  else if (vm.status === 'failed') body = <FailedState vm={vm} />;
  else
    body = (
      <>
        {vm.status === 'partial' && <PartialBanner vm={vm} />}
        <Summary vm={vm} />
        <Tabs {...props} />
        <div
          role="tabpanel"
          id={`panel-${state.tab}`}
          aria-labelledby={`tab-${state.tab}`}
          className="relative min-h-0 flex-1 overflow-hidden"
        >
          {state.tab === 'graph' && <GraphView {...props} />}
          {state.tab === 'findings' && <FindingsView {...props} />}
          {state.tab === 'behavior' && <BehaviorView {...props} />}
          {state.tab === 'plan' && <PlanView {...props} />}
        </div>
      </>
    );
  return (
    <main aria-label="Investigation" className="flex min-h-0 min-w-0 flex-col overflow-hidden max-[760px]:min-h-[640px]">
      {body}
    </main>
  );
}
