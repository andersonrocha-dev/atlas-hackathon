import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'How Atlas works — Change Impact Analyzer',
  description: 'What Atlas investigates, where its evidence comes from, and what it deliberately does not claim.',
};

/** Who produces a step: deterministic code, or an agent that interprets. */
type Actor = 'code' | 'agent';

interface Step {
  n: number;
  title: string;
  detail: string;
  takes: string;
  gives: string;
  actor: Actor;
}

interface Phase {
  id: string;
  label: string;
  steps: Step[];
}

/**
 * The pipeline of spec §7.3, as the steps a real run would take. The `actor`
 * of each step is the spec's fifth principle made visible: code computes the
 * graph, traversal and counts; an agent explains, infers and recommends.
 */
const PHASES: readonly Phase[] = [
  {
    id: 'request',
    label: 'The request',
    steps: [
      {
        n: 1,
        title: 'Read the change request',
        detail:
          'Extract the intent, the acceptance criteria and the assumptions that need confirming. Ambiguity is recorded here, not resolved silently.',
        takes: 'a ticket and its acceptance criteria',
        gives: 'a normalised change intent',
        actor: 'agent',
      },
    ],
  },
  {
    id: 'index',
    label: 'Index',
    steps: [
      {
        n: 2,
        title: 'Index the code',
        detail:
          'Parse an allowlisted set of repository roots: files, exported and imported symbols, and the exact line ranges that will later back every claim.',
        takes: 'a read-only checkout of each service',
        gives: 'symbols, imports and source ranges',
        actor: 'code',
      },
      {
        n: 3,
        title: 'Add what imports cannot show',
        detail:
          'An import graph stops at the repository boundary. HTTP calls, published and consumed events, rule references and test coverage come from the artefacts a team already keeps.',
        takes: 'API contracts, event schemas, service catalogue, coverage',
        gives: 'edges that cross service boundaries',
        actor: 'code',
      },
    ],
  },
  {
    id: 'graph',
    label: 'Graph',
    steps: [
      {
        n: 4,
        title: 'Build one dependency graph',
        detail:
          'Every edge carries a direction, a relationship type and a provenance: derived from source, or declared by a contract. Unresolved links are represented as unresolved, never invented.',
        takes: 'the two indexes above',
        gives: 'a typed, directed graph',
        actor: 'code',
      },
      {
        n: 5,
        title: 'Seed and traverse',
        detail:
          'The intent picks the entry points. Traversal is relation-aware and deterministic — the same input always produces the same paths, so two runs can be compared.',
        takes: 'seed entities and the graph',
        gives: 'reachable candidates and the path to each',
        actor: 'code',
      },
    ],
  },
  {
    id: 'interpret',
    label: 'Interpret',
    steps: [
      {
        n: 6,
        title: 'Separate reachable from changed',
        detail:
          'Reaching a node proves a dependency, not a regression. Each candidate is dispositioned: needs a code change, may need one, verify the behaviour, or unknown — investigate.',
        takes: 'reachable candidates',
        gives: 'a disposition and a reason per node',
        actor: 'agent',
      },
      {
        n: 7,
        title: 'Explain, compare, and plan',
        detail:
          'Baseline behaviour against proposed behaviour, which existing tests cover it, which scenarios are missing, and an implementation order that lowers risk. Every significant claim cites a path, a line range and the excerpt itself.',
        takes: 'dispositioned candidates, rules, existing tests',
        gives: 'findings, a behaviour matrix, a test plan, an ordered plan',
        actor: 'agent',
      },
    ],
  },
  {
    id: 'guard',
    label: 'Guard and show',
    steps: [
      {
        n: 8,
        title: 'Validate before anything is shown',
        detail:
          'Unique ids, referential integrity, valid ranges, acyclic plan dependencies, and every excerpt matching the source it cites. A report that fails is rejected and the failure is displayed — never a partial success dressed as a whole one.',
        takes: 'the assembled report',
        gives: 'a validated report, or named errors',
        actor: 'code',
      },
      {
        n: 9,
        title: 'Render the investigation',
        detail:
          'The impact graph, the findings, the evidence inspector, the behaviour matrix, the plans and the timeline — all derived from the report, never hardcoded.',
        takes: 'a validated report',
        gives: 'the workspace an engineer reads',
        actor: 'code',
      },
    ],
  },
];

const ACTOR_LABEL: Record<Actor, string> = { code: 'deterministic code', agent: 'agent interpretation' };
const ACTOR_STYLE: Record<Actor, string> = {
  code: 'border-verify/50 bg-verify/10 text-verify',
  agent: 'border-review/50 bg-review/10 text-review',
};

interface SourceLayer {
  name: string;
  where: string;
  gives: string;
  confidence: string;
  tone: string;
}

const SOURCES: readonly SourceLayer[] = [
  {
    name: 'The code',
    where: 'A read-only checkout of each service repository.',
    gives: 'Imports, exports, symbols and the line ranges behind every citation.',
    confidence: 'Derived. Reliable, and it stops at the repository boundary.',
    tone: 'text-ok',
  },
  {
    name: 'The contracts between services',
    where: 'OpenAPI or protobuf definitions, event and message schemas, the service catalogue, deployment manifests, coverage reports.',
    gives: 'The edges an import graph can never show: who calls whom, who publishes and who consumes, which test covers which code.',
    confidence: 'Declared. Exactly as good as the artefact it was read from.',
    tone: 'text-verify',
  },
  {
    name: 'What actually happens at runtime',
    where: 'Distributed tracing already collected for observability.',
    gives: 'Evidence that a call really occurs, which corrects a contract that has drifted out of date.',
    confidence: 'Observed. The strongest signal, and the one a stale manifest cannot fake.',
    tone: 'text-ok',
  },
  {
    name: 'The business rules',
    where: 'Rule documents, architecture decision records, policy pages — wherever a team writes down why the system behaves as it does.',
    gives: 'Why a change matters, not only what it touches. This is what separates an impact report from a find-references result.',
    confidence: 'The weakest link when it is missing, and the largest advantage when it exists.',
    tone: 'text-review',
  },
];

interface Disposition {
  label: string;
  meaning: string;
  tone: string;
  glyph: string;
}

const DISPOSITIONS: readonly Disposition[] = [
  { label: 'Change required', meaning: 'The behaviour must change here.', tone: 'text-risk', glyph: '■' },
  { label: 'Potential change', meaning: 'It may have to change; a human decides.', tone: 'text-review', glyph: '◆' },
  { label: 'Verify only', meaning: 'Reachable, but the behaviour should hold. Confirm it.', tone: 'text-verify', glyph: '✓' },
  { label: 'Unknown', meaning: 'Not enough evidence. Stated as a gap, never guessed.', tone: 'text-calm', glyph: '?' },
];

function StepCard({ step, last }: { step: Step; last: boolean }) {
  return (
    <li className={`relative flex gap-5 ${last ? '' : 'pb-7'}`}>
      {/* The spine joins one marker to the next, so the last step of a phase has none. */}
      {!last && <div aria-hidden="true" className="absolute top-9 bottom-0 left-[17px] w-px bg-line" />}
      <span
        aria-hidden="true"
        className="relative z-10 flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-line bg-raised font-mono text-xs text-muted"
      >
        {step.n}
      </span>
      <div className="min-w-0 flex-1 rounded-lg border border-line bg-panel p-4">
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <h4 className="text-[15px] font-semibold text-text">
            <span className="sr-only">Step {step.n}: </span>
            {step.title}
          </h4>
          <span className={`rounded border px-1.5 py-0.5 text-[11px] font-medium ${ACTOR_STYLE[step.actor]}`}>
            {ACTOR_LABEL[step.actor]}
          </span>
        </div>
        <p className="mt-2 text-sm leading-relaxed text-muted">{step.detail}</p>
        <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 border-t border-line pt-3 text-xs">
          <dt className="text-faint">Takes</dt>
          <dd className="text-muted">{step.takes}</dd>
          <dt className="text-faint">Gives</dt>
          <dd className="text-muted">{step.gives}</dd>
        </dl>
      </div>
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

      <main aria-label="How Atlas works" className="mx-auto max-w-4xl px-6 py-12 max-[700px]:px-4">
        <h1 className="text-3xl font-semibold tracking-tight text-text">How Atlas works</h1>

        <p className="mt-6 border-l-2 border-verify pl-5 text-lg leading-relaxed text-text">
          Today, discovering the blast radius of a change depends on institutional knowledge in somebody&rsquo;s head.
          Atlas turns that into an artefact backed by evidence: every claim points at a path, a line range and the
          excerpt itself, and every uncertainty is declared instead of hidden.
        </p>

        <section aria-labelledby="why" className="mt-12">
          <h2 id="why" className="text-xl font-semibold text-text">
            What it is for
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-muted">
            In a large system, a small requirement can reach shared components, API contracts, downstream services,
            authorisation behaviour, audit records and operational workflows. Finding all of it by hand costs time and
            depends on who happens to remember. Missing one path costs a regression, rework and a delay.
          </p>
          <p className="mt-3 text-sm leading-relaxed text-muted">
            Atlas investigates one proposed change and answers six questions: what is being changed and what needs
            clarifying; which files, modules, services and contracts may be affected; why each one is affected and on
            what evidence; which consequences are confirmed, inferred or still unknown; which tests already cover the
            behaviour and which scenarios are missing; and in what order the work should be done. It is read-only with
            respect to the system it studies — it does not apply fixes and it does not deploy.
          </p>
        </section>

        <section aria-labelledby="flow" className="mt-12">
          <h2 id="flow" className="text-xl font-semibold text-text">
            The flow, step by step
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-muted">
            Nine steps in five phases. The tag on each one says who produces it, and that split is deliberate: code
            computes the graph, the traversal and the counts, while an agent explains, infers and recommends. Keeping
            them apart is what makes a run reproducible and an inference auditable.
          </p>

          <div className="mt-7 space-y-8">
            {PHASES.map((phase) => (
              <section key={phase.id} aria-labelledby={`phase-${phase.id}`}>
                <h3
                  id={`phase-${phase.id}`}
                  className="mb-3 font-mono text-[11px] tracking-[0.14em] text-faint uppercase"
                >
                  {phase.label}
                </h3>
                <ol className="list-none pl-0">
                  {phase.steps.map((step, index) => (
                    <StepCard key={step.n} step={step} last={index === phase.steps.length - 1} />
                  ))}
                </ol>
              </section>
            ))}
          </div>
        </section>

        <section aria-labelledby="sources" className="mt-12">
          <h2 id="sources" className="text-xl font-semibold text-text">
            Where the evidence comes from
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-muted">
            In this demo every source is a bundled synthetic fixture. Against a real system they are four layers, and
            each is a thing an engineering organisation already has. Only the first two are described by the current
            specification; the other two are how the approach would be strengthened in production.
          </p>

          <ol className="mt-6 space-y-4">
            {SOURCES.map((layer, index) => (
              <li key={layer.name} className="flex gap-4 rounded-lg border border-line bg-panel p-4">
                <span aria-hidden="true" className="font-mono text-sm text-faint">
                  {index + 1}
                </span>
                <div className="min-w-0">
                  <h3 className="text-[15px] font-semibold text-text">{layer.name}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-muted">{layer.where}</p>
                  <p className="mt-1.5 text-sm leading-relaxed text-muted">{layer.gives}</p>
                  <p className={`mt-2 text-xs ${layer.tone}`}>{layer.confidence}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <section aria-labelledby="claims" className="mt-12">
          <h2 id="claims" className="text-xl font-semibold text-text">
            What Atlas does not claim
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-muted">
            A dependency does not prove a regression. Structure bounds the search; it does not decide the answer. So
            nothing arrives as a flat list of &ldquo;affected&rdquo; files — every node carries how sure the analysis
            is, and &ldquo;I do not know&rdquo; is one of the available answers rather than a silent omission.
          </p>
          <ul className="mt-5 space-y-2.5">
            {DISPOSITIONS.map((d) => (
              <li key={d.label} className="flex items-baseline gap-3 text-sm">
                <span aria-hidden="true" className={`w-4 shrink-0 text-center font-mono ${d.tone}`}>
                  {d.glyph}
                </span>
                <span className={`w-36 shrink-0 font-medium ${d.tone}`}>{d.label}</span>
                <span className="text-muted">{d.meaning}</span>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="today" className="mt-12">
          <h2 id="today" className="text-xl font-semibold text-text">
            What runs today
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-muted">
            What you are looking at is a recorded replay of a synthetic fixture, labelled as one on every screen. The
            analysis engine — repository indexing, graph building and traversal — is not built. What is built is the
            half that does not change when it is: the report contract and its validation, the fictional target system,
            the workspace, and the checks that keep every claim anchored to real content.
          </p>
          <p className="mt-3 text-sm leading-relaxed text-muted">
            The swap point is a single interface with four modes: a connected run against a real harness, an imported
            run artefact, local deterministic analysis, and the recorded replay on screen now. The contract, the
            validation, the graph and this workspace are the same in all four. Only the source of the report changes —
            and the mode is always displayed, because a replay must never be able to pass for an investigation that
            actually ran.
          </p>
        </section>

        <p className="mt-12 border-t border-line pt-6 text-xs text-faint">
          Fictional demo content throughout. The target system, its services, rules, tickets and data are invented for
          this proof of concept; no real organisation&rsquo;s code, records or operational data is involved.
        </p>
      </main>
    </div>
  );
}
