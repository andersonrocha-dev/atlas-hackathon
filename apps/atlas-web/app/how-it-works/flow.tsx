/**
 * The analysis pipeline of spec §7.3 drawn as what it is: a directed acyclic
 * graph, not a row of cards. Two input lanes converge — the change request
 * becomes the seed, the repositories and contracts become the graph — and the
 * business rules join late, at the judging step, because they decide meaning
 * rather than structure.
 *
 * One SVG coordinate system, so every line is computed from the box it leaves
 * and the box it enters; no hand-placed coordinates to drift apart. The list
 * beside it carries the same content for a screen reader, the way the impact
 * graph itself does (spec §6.4).
 */

type Kind = 'in' | 'code' | 'agent';

interface Node {
  id: string;
  title: string;
  sub: string;
  kind: Kind;
  x: number;
  y: number;
}

const W = 180;
const H = 58;
const COL = { a: 16, b: 286, c: 566, d: 846 } as const;
/** Room above the boxes for the column captions. Applied once, below. */
const TOP = 30;

const LANES: readonly { x: number; label: string }[] = [
  { x: COL.a, label: 'inputs' },
  { x: COL.b, label: 'build' },
  { x: COL.c, label: 'analyse' },
  { x: COL.d, label: 'out' },
];

const PLACED: readonly Node[] = [
  { id: 'request', title: 'Change request', sub: 'ticket + criteria', kind: 'in', x: COL.a, y: 16 },
  { id: 'code', title: 'Code', sub: 'read-only checkouts', kind: 'in', x: COL.a, y: 116 },
  { id: 'contracts', title: 'Contracts', sub: 'OpenAPI, events', kind: 'in', x: COL.a, y: 184 },
  { id: 'traces', title: 'Traces', sub: 'what really runs', kind: 'in', x: COL.a, y: 252 },
  { id: 'rules', title: 'Business rules', sub: 'rule docs, ADRs', kind: 'in', x: COL.a, y: 348 },

  { id: 'seed', title: 'Seed entities', sub: 'where the change enters', kind: 'agent', x: COL.b, y: 16 },
  { id: 'graph', title: 'Dependency graph', sub: 'typed, directed edges', kind: 'code', x: COL.b, y: 184 },

  { id: 'traverse', title: 'Impact traversal', sub: 'deterministic reach', kind: 'code', x: COL.c, y: 92 },
  { id: 'judge', title: 'Judge each node', sub: 'disposition + evidence', kind: 'agent', x: COL.c, y: 290 },

  { id: 'report', title: 'Validated report', sub: 'ids, ranges, excerpts', kind: 'code', x: COL.d, y: 160 },
  { id: 'workspace', title: 'Workspace', sub: 'graph, findings, plan', kind: 'code', x: COL.d, y: 290 },
];

/** The offset is applied once here, so edges and boxes can never disagree about it. */
const NODES: readonly Node[] = PLACED.map((node) => ({ ...node, y: node.y + TOP }));

/** `down` edges leave the bottom of a box instead of its right side. */
const EDGES: readonly { from: string; to: string; down?: boolean }[] = [
  { from: 'request', to: 'seed' },
  { from: 'code', to: 'graph' },
  { from: 'contracts', to: 'graph' },
  { from: 'traces', to: 'graph' },
  { from: 'seed', to: 'traverse' },
  { from: 'graph', to: 'traverse' },
  { from: 'traverse', to: 'judge', down: true },
  { from: 'rules', to: 'judge' },
  { from: 'judge', to: 'report' },
  { from: 'report', to: 'workspace', down: true },
];

const STROKE: Record<Kind, string> = {
  in: 'var(--color-line)',
  code: 'color-mix(in srgb, var(--color-verify) 55%, transparent)',
  agent: 'color-mix(in srgb, var(--color-review) 55%, transparent)',
};
const TITLE_FILL: Record<Kind, string> = {
  in: 'var(--color-text)',
  code: 'var(--color-verify)',
  agent: 'var(--color-review)',
};

const byId = (id: string): Node => {
  const node = NODES.find((n) => n.id === id);
  if (!node) throw new Error(`flow: no node "${id}"`);
  return node;
};

/** Right edge to left edge as a smooth curve, or straight down when stacked. */
function path(from: Node, to: Node, down: boolean): string {
  if (down) {
    const x = from.x + W / 2;
    return `M ${x} ${from.y + H} L ${x} ${to.y}`;
  }
  const x1 = from.x + W;
  const y1 = from.y + H / 2;
  const x2 = to.x;
  const y2 = to.y + H / 2;
  const dx = Math.max(40, (x2 - x1) / 2);
  return `M ${x1} ${y1} C ${x1 + dx} ${y1}, ${x2 - dx} ${y2}, ${x2} ${y2}`;
}

export function FlowDiagram() {
  return (
    <div className="overflow-x-auto">
      <svg
        viewBox="0 0 1040 460"
        role="img"
        aria-label="Flow diagram, described by the list that follows."
        className="h-auto w-full min-w-[760px]"
      >
        <defs>
          <marker id="flow-head" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="9" markerHeight="9" orient="auto">
            <path d="M 0 0 L 8 4 L 0 8 z" fill="var(--color-faint)" />
          </marker>
        </defs>

        {LANES.map((lane) => (
          <text
            key={lane.label}
            x={lane.x}
            y="14"
            fontSize="10"
            letterSpacing="1.4"
            fill="var(--color-faint)"
            style={{ textTransform: 'uppercase' }}
          >
            {lane.label}
          </text>
        ))}

        {EDGES.map((edge) => (
          <path
            key={`${edge.from}-${edge.to}`}
            d={path(byId(edge.from), byId(edge.to), edge.down ?? false)}
            fill="none"
            stroke="var(--color-faint)"
            strokeWidth="1.25"
            markerEnd="url(#flow-head)"
          />
        ))}

        {NODES.map((node) => (
          <g key={node.id}>
            <rect
              x={node.x}
              y={node.y}
              width={W}
              height={H}
              rx="8"
              fill="var(--color-panel)"
              stroke={STROKE[node.kind]}
              strokeWidth="1"
            />
            <text x={node.x + 14} y={node.y + 25} fontSize="13.5" fontWeight="600" fill={TITLE_FILL[node.kind]}>
              {node.title}
            </text>
            <text x={node.x + 14} y={node.y + 43} fontSize="11" fill="var(--color-muted)">
              {node.sub}
            </text>
          </g>
        ))}
      </svg>
    </div>
  );
}

/** The diagram's content in reading order, for anyone who cannot see it. */
export function FlowAsList() {
  return (
    <ol className="sr-only">
      <li>The change request becomes the seed entities — where the change enters the system.</li>
      <li>Code, contracts and traces are indexed into one typed dependency graph.</li>
      <li>The seed entities and the dependency graph together drive a deterministic impact traversal.</li>
      <li>The traversal result and the business rules are judged into a disposition and evidence per node.</li>
      <li>The judgement becomes a validated report, which the workspace renders.</li>
    </ol>
  );
}
