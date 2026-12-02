import type { Metadata } from 'next';
import Link from 'next/link';
import { FlowAsList, FlowDiagram } from './flow';

export const metadata: Metadata = {
  title: 'How Atlas works — Change Impact Analyzer',
  description: 'The flow from a change request to an evidence-backed report, in one diagram.',
};

interface Bucket {
  glyph: string;
  label: string;
  count: number;
  tone: string;
  border: string;
  nodes: string[];
}

/**
 * The real result of the bundled CVS-DEMO-2841 investigation: 15 nodes across
 * nine domains, from one ticket. Counts match the report the workspace renders.
 */
const BUCKETS: readonly Bucket[] = [
  {
    glyph: '■',
    label: 'Change required',
    count: 7,
    tone: 'text-risk',
    border: 'border-risk/40',
    nodes: ['permissions.ts', 'BR-02', 'audit contract', 'BR-06', 'pharmacy selector', '2 test suites'],
  },
  {
    glyph: '◆',
    label: 'Potential change',
    count: 3,
    tone: 'text-review',
    border: 'border-review/40',
    nodes: ['audit writer', 'request controller', 'request editor'],
  },
  {
    glyph: '✓',
    label: 'Verify only',
    count: 4,
    tone: 'text-verify',
    border: 'border-verify/40',
    nodes: ['submitRequest', 'notification router', 'RequestSubmitted', 'reporting aggregate'],
  },
  {
    glyph: '?',
    label: 'Unknown — investigate',
    count: 1,
    tone: 'text-calm',
    border: 'border-calm/40',
    nodes: ['region lookup'],
  },
];

const LEGEND: readonly { label: string; className: string }[] = [
  { label: 'input', className: 'border-line text-faint' },
  { label: 'deterministic code', className: 'border-verify/50 text-verify' },
  { label: 'agent interpretation', className: 'border-review/50 text-review' },
];

export default function HowItWorks() {
  return (
    <div className="min-h-dvh bg-ink">
      <header className="sticky top-0 z-20 flex flex-wrap items-center gap-x-5 gap-y-2 border-b border-line bg-panel px-4 py-2.5">
        <p className="flex items-baseline gap-2 text-sm">
          <span className="font-semibold tracking-tight text-text">Atlas</span>
          <span className="text-faint" aria-hidden="true">
            /
          </span>
          <span className="text-muted">How it works</span>
        </p>
        <p className="rounded border border-review/60 bg-review/10 px-2 py-0.5 text-xs font-medium text-review">
          Synthetic demo environment
        </p>
        <Link
          href="/"
          className="ml-auto rounded border border-line px-3 py-1 text-xs font-medium text-text hover:bg-raised"
        >
          Back to the workspace
        </Link>
      </header>

      <main aria-label="How Atlas works" className="mx-auto max-w-6xl px-6 py-10 max-[700px]:px-4">
        <h1 className="text-2xl font-semibold tracking-tight text-text">How Atlas works</h1>

        <p className="mt-5 max-w-3xl border-l-2 border-verify pl-5 text-[17px] leading-relaxed text-text">
          Today, discovering the blast radius of a change depends on institutional knowledge in somebody&rsquo;s head.
          Atlas turns that into an artefact backed by evidence: every claim points at a path, a line range and the
          excerpt itself, and every uncertainty is declared instead of hidden.
        </p>

        <section aria-labelledby="flow" className="mt-10">
          <div className="flex flex-wrap items-baseline gap-x-6 gap-y-2">
            <h2 id="flow" className="text-base font-semibold text-text">
              The flow
            </h2>
            <ul className="flex flex-wrap gap-2">
              {LEGEND.map((item) => (
                <li
                  key={item.label}
                  className={`rounded border px-1.5 py-0.5 font-mono text-[10px] ${item.className}`}
                >
                  {item.label}
                </li>
              ))}
            </ul>
          </div>

          <div className="mt-4">
            <FlowDiagram />
            <FlowAsList />
          </div>

          <p className="mt-3 max-w-3xl text-xs leading-relaxed text-faint">
            Two lanes converge: the request becomes the seed, the repositories and their contracts become the graph.
            The business rules join late, at the judging step, because they decide meaning rather than structure. Code
            computes the graph, the traversal and the counts; an agent explains, infers and recommends — which is what
            makes a run reproducible and an inference auditable.
          </p>
        </section>

        <section aria-labelledby="radius" className="mt-10">
          <h2 id="radius" className="text-base font-semibold text-text">
            What comes out
          </h2>
          <p className="mt-2 max-w-3xl text-sm text-muted">
            One ticket in the bundled demo — delegated regional submissions — reaches{' '}
            <span className="text-text">15 nodes across nine domains</span>, each with a verdict rather than a flat
            &ldquo;affected&rdquo; list. Reaching a node proves a dependency, not a regression.
          </p>
          <ul className="mt-4 grid grid-cols-4 gap-3 max-[1000px]:grid-cols-2 max-[620px]:grid-cols-1">
            {BUCKETS.map((b) => (
              <li key={b.label} className={`rounded-lg border bg-panel p-3.5 ${b.border}`}>
                <p className="flex items-baseline gap-2">
                  <span aria-hidden="true" className={`font-mono text-sm ${b.tone}`}>
                    {b.glyph}
                  </span>
                  <span className={`text-[13.5px] font-semibold ${b.tone}`}>{b.label}</span>
                  <span className="ml-auto font-mono text-sm text-text">{b.count}</span>
                </p>
                <ul className="mt-2.5 flex flex-wrap gap-1">
                  {b.nodes.map((node) => (
                    <li key={node} className="rounded border border-line px-1.5 py-0.5 text-[11px] text-muted">
                      {node}
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="today" className="mt-10">
          <h2 id="today" className="text-base font-semibold text-text">
            What runs today
          </h2>
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted">
            Every input in that diagram is a bundled synthetic fixture, and what you are looking at is a recorded
            replay, labelled as one on every screen. The analysis engine is not built; what is built is the half that
            does not change when it is — the report contract and its validation, the target system, this workspace,
            and the checks that keep every claim anchored to real content. The swap point is one interface with four
            modes, and the mode is always on screen, because a replay must never pass for an investigation that
            actually ran.
          </p>
        </section>

        <p className="mt-10 border-t border-line pt-5 text-xs text-faint">
          Fictional demo content throughout. The target system, its services, rules, tickets and data are invented for
          this proof of concept.
        </p>
      </main>
    </div>
  );
}
