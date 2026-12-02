import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'How Atlas works — Change Impact Analyzer',
  description: 'The flow from a change request to an evidence-backed report, in one diagram.',
};

/** Who produces a stage: deterministic code, an agent that interprets, or neither. */
type Actor = 'in' | 'code' | 'agent' | 'both';

const ACTOR_LABEL: Record<Actor, string> = {
  in: 'input',
  code: 'code',
  agent: 'agent',
  both: 'code + agent',
};
const ACTOR_STYLE: Record<Actor, string> = {
  in: 'border-line text-faint',
  code: 'border-verify/50 text-verify',
  agent: 'border-review/50 text-review',
  both: 'border-calm/50 text-calm',
};

interface Stage {
  n: number;
  title: string;
  chips: string[];
  actor: Actor;
}

/** The pipeline of spec §7.3, compressed to what fits on one screen. */
const STAGES: readonly Stage[] = [
  { n: 1, title: 'Change request', chips: ['ticket', 'acceptance criteria'], actor: 'in' },
  { n: 2, title: 'Read the system', chips: ['code', 'contracts', 'traces', 'rules'], actor: 'code' },
  { n: 3, title: 'One typed graph', chips: ['across every service'], actor: 'code' },
  { n: 4, title: 'Traverse, then judge', chips: ['code finds reach', 'agent decides impact'], actor: 'both' },
  { n: 5, title: 'Validated report', chips: ['findings', 'evidence', 'plan'], actor: 'code' },
];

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

interface Source {
  name: string;
  from: string;
  tone: string;
}

const SOURCES: readonly Source[] = [
  { name: 'Code', from: 'A read-only checkout of each service.', tone: 'text-ok' },
  { name: 'Contracts', from: 'OpenAPI, event schemas, service catalogue, coverage.', tone: 'text-verify' },
  { name: 'Traces', from: 'Distributed tracing — proves a call really happens.', tone: 'text-ok' },
  { name: 'Rules', from: 'Rule docs and ADRs — why a change matters, not just what it touches.', tone: 'text-review' },
];

function StageBox({ stage, last }: { stage: Stage; last: boolean }) {
  return (
    <li className="relative flex min-w-0 flex-col gap-2 rounded-lg border border-line bg-panel p-3.5">
      {/* The connector sits in the grid gap, and the stack below 900px drops it. */}
      {!last && (
        <span
          aria-hidden="true"
          className="absolute top-1/2 -right-[19px] -translate-y-1/2 text-base text-faint max-[900px]:hidden"
        >
          →
        </span>
      )}
      <div className="flex items-baseline gap-2">
        <span aria-hidden="true" className="font-mono text-[11px] text-faint">
          {stage.n}
        </span>
        <h3 className="text-[13.5px] leading-tight font-semibold text-text">
          <span className="sr-only">Stage {stage.n}: </span>
          {stage.title}
        </h3>
      </div>
      <ul className="flex flex-col gap-1">
        {stage.chips.map((chip) => (
          <li key={chip} className="text-xs leading-snug text-muted">
            {chip}
          </li>
        ))}
      </ul>
      <span
        className={`mt-auto w-fit rounded border px-1.5 py-0.5 font-mono text-[10px] ${ACTOR_STYLE[stage.actor]}`}
      >
        {ACTOR_LABEL[stage.actor]}
      </span>
    </li>
  );
}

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
          <h2 id="flow" className="text-base font-semibold text-text">
            The flow
          </h2>
          <ol className="mt-4 grid grid-cols-5 gap-x-8 max-[900px]:grid-cols-2 max-[900px]:gap-3 max-[560px]:grid-cols-1">
            {STAGES.map((stage, index) => (
              <StageBox key={stage.n} stage={stage} last={index === STAGES.length - 1} />
            ))}
          </ol>
          <p className="mt-3 text-xs text-faint">
            Code computes the graph, the traversal and the counts. An agent explains, infers and recommends. Keeping
            them apart is what makes a run reproducible and an inference auditable.
          </p>
        </section>

        <section aria-labelledby="radius" className="mt-10">
          <h2 id="radius" className="text-base font-semibold text-text">
            What comes out
          </h2>
          <p className="mt-2 text-sm text-muted">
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

        <section aria-labelledby="sources" className="mt-10">
          <h2 id="sources" className="text-base font-semibold text-text">
            Where it reads from, against a real system
          </h2>
          <ul className="mt-4 grid grid-cols-4 gap-3 max-[1000px]:grid-cols-2 max-[620px]:grid-cols-1">
            {SOURCES.map((s) => (
              <li key={s.name} className="rounded-lg border border-line bg-panel p-3.5">
                <h3 className={`text-[13.5px] font-semibold ${s.tone}`}>{s.name}</h3>
                <p className="mt-1.5 text-xs leading-snug text-muted">{s.from}</p>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-xs text-faint">
            Here every source is a bundled synthetic fixture. Only the first two are in the current specification; the
            other two are how the approach would be strengthened in production.
          </p>
        </section>

        <section aria-labelledby="today" className="mt-10">
          <h2 id="today" className="text-base font-semibold text-text">
            What runs today
          </h2>
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted">
            A recorded replay of a synthetic fixture, labelled as one on every screen. The analysis engine is not
            built; what is built is the half that does not change when it is — the report contract and its validation,
            the target system, this workspace, and the checks that keep every claim anchored to real content. The swap
            point is one interface with four modes, and the mode is always on screen, because a replay must never pass
            for an investigation that actually ran.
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
