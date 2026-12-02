import type { Evidence, Finding, InvestigationReport } from '@atlas/analysis-contracts';
import { DISPOSITION_META, findingsForNode, LAYERS, layerOf, orderPlan } from '../lib/derive';
import { CertaintyTag, DispositionTag, SectionTitle, SeverityTag } from './tags';
import type { PanelProps } from './workspace';

const SOURCE_KIND: Record<Evidence['sourceKind'], string> = {
  static: 'Static analysis',
  declared: 'Declared in code or docs',
  executed: 'Executed',
  agent_inference: 'Agent inference',
};

function EvidenceBlock({ evidence, onOpen }: { evidence: Evidence; onOpen?: () => void }) {
  const lines = evidence.excerpt.split('\n');
  return (
    <figure className="overflow-hidden rounded border border-line bg-ink">
      <figcaption className="border-b border-line px-2.5 py-1 text-[11px]">
        {onOpen ? (
          <button type="button" onClick={onOpen} className="block text-left font-mono [overflow-wrap:anywhere] text-text hover:text-verify">
            {evidence.path}:{evidence.startLine}–{evidence.endLine}
          </button>
        ) : (
          <span className="block font-mono [overflow-wrap:anywhere] text-text">
            {evidence.path}:{evidence.startLine}–{evidence.endLine}
          </span>
        )}
        <span className="block text-faint">{SOURCE_KIND[evidence.sourceKind]}</span>
      </figcaption>
      <pre className="overflow-x-auto py-1.5 font-mono text-[11.5px] leading-[1.55] text-muted">
        {lines.map((line, i) => (
          <span key={i} className="block pr-2.5">
            <span aria-hidden="true" className="inline-block w-9 pr-2 text-right text-faint select-none">
              {evidence.startLine + i}
            </span>
            {line}
          </span>
        ))}
      </pre>
    </figure>
  );
}

function evidenceFor(report: InvestigationReport, ids: readonly string[]): Evidence[] {
  return ids.map((id) => report.evidence.find((e) => e.id === id)).filter((e): e is Evidence => Boolean(e));
}

function PathList({ finding, report }: { finding: Finding; report: InvestigationReport }) {
  const label = (id: string) => report.nodes.find((n) => n.id === id)?.label ?? id;
  return (
    <ul className="space-y-1.5">
      {finding.paths.map((path, i) => (
        <li key={i} className="text-xs leading-relaxed">
          <span className="text-text">{path.nodeIds.map(label).join(' → ')}</span>
          <span className="block text-muted">{path.explanation}</span>
        </li>
      ))}
    </ul>
  );
}

function Block({ title, children, count }: { title: string; children: React.ReactNode; count?: number }) {
  return (
    <section className="space-y-1.5">
      <SectionTitle count={count}>{title}</SectionTitle>
      {children}
    </section>
  );
}

function TestGaps({ report, findingIds }: { report: InvestigationReport; findingIds: Set<string> }) {
  const gaps = report.tests.filter((t) => t.status !== 'existing' && t.findingIds.some((id) => findingIds.has(id)));
  if (gaps.length === 0) return null;
  return (
    <Block title="Test gaps" count={gaps.length}>
      <ul className="list-disc space-y-1 pl-4 text-xs text-muted">
        {gaps.map((t) => (
          <li key={t.id}>
            <span className="text-text">{t.title}</span> ({t.kind === 'negative' ? 'negative authorization' : t.kind}, not run)
          </li>
        ))}
      </ul>
    </Block>
  );
}

function NodeDetail({ vm, dispatch, id }: Pick<PanelProps, 'vm' | 'dispatch'> & { id: string }) {
  const report = vm.report!;
  const node = report.nodes.find((n) => n.id === id);
  if (!node) return null;
  const findings = findingsForNode(report, id).filter((f) => vm.frame.findings.has(f.id));
  const disposition = vm.dispositions.get(id) ?? 'unaffected';
  const paths = findings.flatMap((f) => f.paths.filter((p) => p.nodeIds.includes(id)).map((p) => ({ f, p })));
  return (
    <>
      <header className="space-y-1">
        <h2 className="text-[15px] font-semibold text-text">{node.label}</h2>
        <p className="text-xs text-muted">
          {LAYERS.find((l) => l.id === layerOf(node))?.label}, <span className="font-mono">{node.domain}</span>
        </p>
        <DispositionTag disposition={disposition} />
      </header>
      <Block title="Why it is affected">
        {findings.length === 0 ? (
          <p className="text-xs text-muted">
            {vm.status === 'running'
              ? 'Still being assessed.'
              : 'No finding touches this item. It appears as context on an impact path.'}
          </p>
        ) : (
          <ul className="space-y-2">
            {findings.map((f) => (
              <li key={f.id}>
                <button
                  type="button"
                  onClick={() => dispatch({ type: 'select', selection: { type: 'finding', id: f.id } })}
                  className="text-left text-[13px] font-medium text-text hover:text-verify"
                >
                  {f.title}
                </button>
                <p className="text-xs leading-relaxed text-muted">{f.summary}</p>
              </li>
            ))}
          </ul>
        )}
      </Block>
      {paths.length > 0 && (
        <Block title="Impact paths through here" count={paths.length}>
          <ul className="space-y-1.5 text-xs leading-relaxed">
            {paths.map(({ f, p }, i) => (
              <li key={`${f.id}-${i}`}>
                <span className="text-text">
                  {p.nodeIds.map((n) => report.nodes.find((x) => x.id === n)?.label ?? n).join(' → ')}
                </span>
                <span className="block text-muted">{p.explanation}</span>
              </li>
            ))}
          </ul>
        </Block>
      )}
      {findings[0] && (
        <Block title="Recommended action">
          <p className="text-xs leading-relaxed text-text">{findings[0].recommendation}</p>
        </Block>
      )}
      <Block title="Evidence" count={node.evidenceIds.length}>
        <div className="space-y-2">
          {evidenceFor(report, node.evidenceIds).map((e) => (
            <EvidenceBlock key={e.id} evidence={e} />
          ))}
        </div>
      </Block>
      <TestGaps report={report} findingIds={new Set(findings.map((f) => f.id))} />
    </>
  );
}

function FindingDetail({ vm, dispatch, id }: Pick<PanelProps, 'vm' | 'dispatch'> & { id: string }) {
  const report = vm.report!;
  const finding = report.findings.find((f) => f.id === id);
  if (!finding) return null;
  return (
    <>
      <header className="space-y-1.5">
        <h2 className="text-[15px] font-semibold text-text">{finding.title}</h2>
        <div className="flex flex-wrap gap-x-2.5 gap-y-1">
          <DispositionTag disposition={finding.disposition} />
          <SeverityTag severity={finding.severity} />
          <CertaintyTag certainty={finding.certainty} />
        </div>
        <p className="text-xs leading-relaxed text-muted">{finding.summary}</p>
      </header>
      <Block title="Affected items" count={finding.nodeIds.length}>
        <ul className="flex flex-wrap gap-1.5">
          {finding.nodeIds.map((nid) => (
            <li key={nid}>
              <button
                type="button"
                onClick={() => dispatch({ type: 'select', selection: { type: 'node', id: nid } })}
                className="rounded border border-line px-1.5 py-0.5 text-xs text-text hover:border-verify"
              >
                {report.nodes.find((n) => n.id === nid)?.label ?? nid}
              </button>
            </li>
          ))}
        </ul>
      </Block>
      {finding.paths.length > 0 && (
        <Block title="Impact paths" count={finding.paths.length}>
          <PathList finding={finding} report={report} />
        </Block>
      )}
      <Block title="Recommended action">
        <p className="text-xs leading-relaxed text-text">{finding.recommendation}</p>
      </Block>
      <Block title="Evidence" count={finding.evidenceIds.length}>
        <div className="space-y-2">
          {evidenceFor(report, finding.evidenceIds).map((e) => (
            <EvidenceBlock key={e.id} evidence={e} />
          ))}
        </div>
      </Block>
      <TestGaps report={report} findingIds={new Set([finding.id])} />
    </>
  );
}

function StepDetail({ vm, dispatch, id }: Pick<PanelProps, 'vm' | 'dispatch'> & { id: string }) {
  const report = vm.report!;
  const steps = orderPlan(report.plan);
  const index = steps.findIndex((s) => s.id === id);
  const step = steps[index];
  if (!step) return null;
  const tests = report.tests.filter((t) => step.testIds.includes(t.id));
  return (
    <>
      <header className="space-y-1">
        <p className="text-xs text-faint">Step {index + 1} of {steps.length}</p>
        <h2 className="text-[15px] font-semibold text-text">{step.title}</h2>
        <p className="text-xs leading-relaxed text-muted">{step.description}</p>
      </header>
      <Block title="Depends on">
        {step.dependsOn.length === 0 ? (
          <p className="text-xs text-muted">No prerequisites.</p>
        ) : (
          <ul className="space-y-1">
            {step.dependsOn.map((d) => (
              <li key={d}>
                <button
                  type="button"
                  onClick={() => dispatch({ type: 'select', selection: { type: 'step', id: d } })}
                  className="text-left text-xs text-text hover:text-verify"
                >
                  Step {steps.findIndex((s) => s.id === d) + 1}: {steps.find((s) => s.id === d)?.title}
                </button>
              </li>
            ))}
          </ul>
        )}
      </Block>
      <Block title="Addresses" count={step.findingIds.length}>
        <ul className="space-y-1">
          {step.findingIds.map((fid) => (
            <li key={fid}>
              <button
                type="button"
                onClick={() => dispatch({ type: 'select', selection: { type: 'finding', id: fid } })}
                className="text-left text-xs text-text hover:text-verify"
              >
                {report.findings.find((f) => f.id === fid)?.title ?? fid}
              </button>
            </li>
          ))}
        </ul>
      </Block>
      <Block title="Candidate files" count={step.candidateFiles.length}>
        <ul className="space-y-0.5 font-mono text-[11.5px] break-all text-muted">
          {step.candidateFiles.map((f) => (
            <li key={f}>{f}</li>
          ))}
        </ul>
      </Block>
      {tests.length > 0 && (
        <Block title="Tests for this step" count={tests.length}>
          <ul className="list-disc space-y-1 pl-4 text-xs text-muted">
            {tests.map((t) => (
              <li key={t.id}>
                <span className="text-text">{t.title}</span> (not run)
              </li>
            ))}
          </ul>
        </Block>
      )}
    </>
  );
}

function EvidenceDetail({ vm, dispatch, id }: Pick<PanelProps, 'vm' | 'dispatch'> & { id: string }) {
  const report = vm.report!;
  const evidence = report.evidence.find((e) => e.id === id);
  if (!evidence) return null;
  const citing = report.nodes.filter((n) => n.evidenceIds.includes(id));
  return (
    <>
      <header>
        <h2 className="font-mono text-[13px] font-semibold break-all text-text">{evidence.path}</h2>
        <p className="text-xs text-muted">
          Lines {evidence.startLine}–{evidence.endLine}, revision <span className="font-mono">{evidence.revision}</span>
        </p>
      </header>
      <EvidenceBlock evidence={evidence} />
      <Block title="Cited by" count={citing.length}>
        <ul className="flex flex-wrap gap-1.5">
          {citing.map((n) => (
            <li key={n.id}>
              <button
                type="button"
                onClick={() => dispatch({ type: 'select', selection: { type: 'node', id: n.id } })}
                className="rounded border border-line px-1.5 py-0.5 text-xs text-text hover:border-verify"
              >
                {n.label}
              </button>
            </li>
          ))}
        </ul>
      </Block>
    </>
  );
}

export function Inspector({ vm, state, dispatch }: PanelProps) {
  const open = state.inspectorOpen;
  const selection = state.selection;
  const hasContent = vm.report && vm.status !== 'idle' && vm.status !== 'invalid' && vm.status !== 'failed';

  if (!open) {
    return (
      <aside aria-label="Inspector" className="border-l border-line bg-panel max-[1100px]:hidden">
        <button
          type="button"
          onClick={() => dispatch({ type: 'inspector', open: true })}
          aria-expanded={false}
          aria-controls="inspector-panel"
          className="flex h-full w-full items-start justify-center pt-3 text-muted hover:text-text"
          title="Show inspector"
        >
          <span aria-hidden="true">‹</span>
          <span className="sr-only">Show inspector</span>
        </button>
      </aside>
    );
  }

  let body: React.ReactNode;
  if (!hasContent) {
    body = <p className="text-xs text-muted">Details for the selected item appear here once a run has results.</p>;
  } else if (!selection) {
    body = (
      <div className="space-y-2 text-xs text-muted">
        <p>Select an item in the graph, a finding, a plan step or an evidence reference to see its details.</p>
        <p className="text-faint">
          The graph uses {Object.values(DISPOSITION_META).map((m) => `${m.glyph} ${m.label.toLowerCase()}`).join(', ')}.
        </p>
      </div>
    );
  } else if (selection.type === 'node') body = <NodeDetail vm={vm} dispatch={dispatch} id={selection.id} />;
  else if (selection.type === 'finding') body = <FindingDetail vm={vm} dispatch={dispatch} id={selection.id} />;
  else if (selection.type === 'step') body = <StepDetail vm={vm} dispatch={dispatch} id={selection.id} />;
  else body = <EvidenceDetail vm={vm} dispatch={dispatch} id={selection.id} />;

  // Below 1100px the inspector floats over the center as a drawer, shown only for a selection.
  const drawerHidden = !selection ? 'max-[1100px]:hidden' : '';
  return (
    <aside
      id="inspector-panel"
      aria-label="Inspector"
      className={`flex min-h-0 flex-col border-l border-line bg-panel max-[1100px]:fixed max-[1100px]:top-[52px] max-[1100px]:right-0 max-[1100px]:bottom-0 max-[1100px]:z-40 max-[1100px]:w-[min(380px,92vw)] max-[1100px]:shadow-[-8px_0_24px_rgba(0,0,0,0.45)] max-[760px]:top-0 ${drawerHidden}`}
    >
      <div className="flex items-center justify-between border-b border-line px-3 py-2">
        <p className="text-[13px] font-semibold text-text">Inspector</p>
        <div className="flex gap-1">
          {selection && (
            <button
              type="button"
              onClick={() => dispatch({ type: 'select', selection: null })}
              className="rounded px-1.5 py-0.5 text-xs text-muted hover:bg-raised hover:text-text"
            >
              Clear
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              if (window.matchMedia('(max-width: 1100px)').matches) dispatch({ type: 'select', selection: null });
              else dispatch({ type: 'inspector', open: false });
            }}
            aria-expanded={true}
            aria-controls="inspector-panel"
            className="rounded px-1.5 py-0.5 text-xs text-muted hover:bg-raised hover:text-text"
          >
            <span aria-hidden="true">›</span> Hide
          </button>
        </div>
      </div>
      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-3 py-3">{body}</div>
    </aside>
  );
}
