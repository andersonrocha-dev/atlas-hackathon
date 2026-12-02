import { TEST_KINDS, type TestRecommendation } from '@atlas/analysis-contracts';
import { orderPlan } from '../lib/derive';
import { SectionTitle } from './tags';
import type { PanelProps } from './workspace';

const KIND_TITLE: Record<TestRecommendation['kind'], string> = {
  unit: 'Unit',
  integration: 'Integration',
  contract: 'Contract',
  ui: 'UI',
  negative: 'Negative authorization',
};

const STATUS_TEXT: Record<TestRecommendation['status'], string> = {
  existing: 'Existing',
  missing: 'Proposed, missing today',
  needs_update: 'Existing, needs update',
  unknown: 'Coverage unknown',
};

const EXECUTION_TEXT: Record<TestRecommendation['execution'], string> = {
  not_run: 'Not run',
  passed: 'Passed',
  failed: 'Failed',
};

function TestItem({ test }: { test: TestRecommendation }) {
  return (
    <li className="rounded border border-line px-2.5 py-1.5 text-xs">
      <p className="flex flex-wrap items-baseline justify-between gap-2">
        <span className="font-medium text-text">{test.title}</span>
        <span className="text-[11px] text-faint">
          {STATUS_TEXT[test.status]}, {EXECUTION_TEXT[test.execution].toLowerCase()}
        </span>
      </p>
      <p className="mt-0.5 leading-relaxed text-muted">
        Given {test.given}; when {test.when}; then {test.then}.
      </p>
    </li>
  );
}

export function PlanView({ vm, state, dispatch }: PanelProps) {
  const report = vm.report;
  if (!report) return null;
  const steps = orderPlan(report.plan);
  const number = new Map(steps.map((s, i) => [s.id, i + 1]));
  const findingTitle = (id: string) => report.findings.find((f) => f.id === id)?.title ?? id;
  return (
    <div className="grid h-full grid-cols-1 gap-6 overflow-y-auto px-4 py-3 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <section className="space-y-2">
        <SectionTitle count={steps.length}>Implementation plan</SectionTitle>
        <p className="text-xs text-faint">Ordered so that every step comes after the steps it depends on.</p>
        <ol className="space-y-2">
          {steps.map((step) => {
            const selected = state.selection?.type === 'step' && state.selection.id === step.id;
            return (
              <li key={step.id}>
                <button
                  type="button"
                  aria-pressed={selected}
                  onClick={() => dispatch({ type: 'select', selection: { type: 'step', id: step.id } })}
                  className={`flex w-full gap-3 rounded-md border px-3 py-2 text-left ${
                    selected ? 'border-verify bg-verify/10' : 'border-line hover:bg-raised'
                  }`}
                >
                  <span className="mt-px flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-line text-[11px] font-semibold text-text tabular-nums">
                    {number.get(step.id)}
                  </span>
                  <span className="min-w-0">
                    <span className="block text-[13px] font-medium text-text">{step.title}</span>
                    <span className="mt-0.5 block text-xs leading-relaxed text-muted">{step.description}</span>
                    <span className="mt-1 block text-[11px] text-faint">
                      {step.dependsOn.length > 0
                        ? `After step ${step.dependsOn.map((d) => number.get(d) ?? d).join(', ')}`
                        : 'No prerequisites'}
                      {step.findingIds.length > 0 && `. Addresses: ${step.findingIds.map(findingTitle).join('; ')}`}
                    </span>
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      </section>
      <section className="space-y-3">
        <SectionTitle count={report.tests.length}>Test plan</SectionTitle>
        <p className="text-xs text-faint">Nothing has been executed. Every test below is a plan, including existing ones.</p>
        {TEST_KINDS.map((kind) => {
          const tests = report.tests.filter((t) => t.kind === kind);
          if (tests.length === 0) return null;
          const existing = tests.filter((t) => t.status === 'existing' || t.status === 'needs_update');
          const proposed = tests.filter((t) => !existing.includes(t));
          return (
            <div key={kind} className="space-y-1.5">
              <h3 className="text-[13px] font-semibold text-text">
                {KIND_TITLE[kind]} <span className="font-normal text-faint">{tests.length}</span>
              </h3>
              {existing.length > 0 && (
                <div>
                  <p className="mb-1 text-[11px] text-faint">Existing coverage</p>
                  <ul className="space-y-1.5">{existing.map((t) => <TestItem key={t.id} test={t} />)}</ul>
                </div>
              )}
              {proposed.length > 0 && (
                <div>
                  <p className="mb-1 text-[11px] text-faint">Proposed</p>
                  <ul className="space-y-1.5">{proposed.map((t) => <TestItem key={t.id} test={t} />)}</ul>
                </div>
              )}
            </div>
          );
        })}
      </section>
    </div>
  );
}
