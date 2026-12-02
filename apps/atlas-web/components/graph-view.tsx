'use client';

import {
  Controls,
  EdgeLabelRenderer,
  Handle,
  MarkerType,
  Panel,
  Position,
  ReactFlow,
  ReactFlowProvider,
  useReactFlow,
  type Edge,
  type EdgeProps,
  type Node,
  type NodeProps,
} from '@xyflow/react';
import type { Disposition, GraphNode } from '@atlas/analysis-contracts';
import { memo, useMemo, useRef } from 'react';
import { DISPOSITION_META, edgeRole, LAYERS, layerOf, type EdgeRole } from '../lib/derive';
import { useFitOnResize } from '../lib/fit-on-resize';
import { COLUMN_GAP, layeredLayout, NODE_HEIGHT, NODE_WIDTH } from '../lib/layout';
import { usePrefersReducedMotion } from '../lib/use-reduced-motion';
import { FilterBar } from './filter-bar';
import { DISPOSITION_STYLE, DispositionTag } from './tags';
import type { PanelProps } from './workspace';

const KIND_LABEL: Record<GraphNode['kind'], string> = {
  feature: 'UI feature',
  module: 'Module',
  service: 'Service',
  contract: 'Contract or event',
  rule: 'Business rule',
  test: 'Test',
  request: 'Change request',
};

const KIND_GLYPH: Record<GraphNode['kind'], string> = {
  feature: '▭',
  module: '{}',
  service: '⇄',
  contract: '⧉',
  rule: '§',
  test: '✓',
  request: '✎',
};

type ImpactData = {
  node: GraphNode;
  disposition: Disposition;
  assessing: boolean;
  selected: boolean;
  emphasis: 'normal' | 'lit' | 'dim';
  seed: boolean;
  onSelect: (id: string) => void;
};
type LaneData = { label: string; count: number; width: number; height: number };
type ImpactNodeType = Node<ImpactData, 'impact'>;
type LaneNodeType = Node<LaneData, 'lane'>;

const sides = [
  ['l', Position.Left],
  ['r', Position.Right],
  ['t', Position.Top],
  ['b', Position.Bottom],
] as const;

const ImpactNode = memo(function ImpactNode({ data }: NodeProps<ImpactNodeType>) {
  const { node, disposition, assessing, selected, emphasis, seed } = data;
  const style = DISPOSITION_STYLE[disposition];
  const label = assessing ? 'Assessing' : DISPOSITION_META[disposition].label;
  return (
    <div
      className={`atlas-reveal relative rounded-md border bg-panel transition-opacity ${style.border} ${
        emphasis === 'dim' ? 'opacity-30' : ''
      } ${selected ? `ring-2 ring-offset-2 ring-offset-ink ${style.ring}` : ''} ${emphasis === 'lit' && !selected ? 'shadow-[0_0_0_1px_var(--color-text)]' : ''}`}
      style={{ width: NODE_WIDTH, height: NODE_HEIGHT }}
    >
      {sides.map(([id, position]) => (
        <span key={id}>
          <Handle type="source" id={`${id}-s`} position={position} isConnectable={false} />
          <Handle type="target" id={`${id}-t`} position={position} isConnectable={false} />
        </span>
      ))}
      <span aria-hidden="true" className={`absolute inset-y-0 left-0 w-1 rounded-l-md ${assessing ? 'bg-line' : style.bar}`} />
      <button
        type="button"
        onClick={() => data.onSelect(node.id)}
        aria-pressed={selected}
        aria-label={`${node.label}, ${KIND_LABEL[node.kind]} in ${node.domain}, ${label}${seed ? ', where the change enters' : ''}`}
        className="nodrag nopan flex h-full w-full flex-col justify-center gap-0.5 rounded-md py-1.5 pr-2 pl-3 text-left hover:bg-raised"
      >
        <span className="flex items-center gap-1.5">
          <span aria-hidden="true" className="w-4 shrink-0 text-center font-mono text-[11px] text-faint">
            {KIND_GLYPH[node.kind]}
          </span>
          <span className="truncate text-[12.5px] font-medium text-text">{node.label}</span>
        </span>
        <span className="flex items-center gap-1.5 pl-5.5">
          {assessing ? (
            <span className="text-[11px] text-faint">Assessing…</span>
          ) : (
            <DispositionTag disposition={disposition} />
          )}
          {seed && (
            <span className="text-[11px] text-muted" title="An impact path starts here: the change request touches this item directly.">
              <span aria-hidden="true">◉</span> entry
            </span>
          )}
        </span>
      </button>
    </div>
  );
});

function LaneNode({ data }: NodeProps<LaneNodeType>) {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none rounded-lg border border-line/60 bg-raised/25"
      style={{ width: data.width, height: data.height }}
    >
      <p className="px-3 pt-2 text-[12px] font-semibold text-muted">
        {data.label} <span className="font-normal text-faint">{data.count}</span>
      </p>
    </div>
  );
}

const nodeTypes = { impact: ImpactNode, lane: LaneNode };

/**
 * An edge that spans more than one column cannot go straight across: it would
 * be drawn over every box between its ends. This one leaves sideways into the
 * gutter beside its column, drops to a reserved channel under the lanes, runs
 * along it, then rises in the gutter beside the target and enters from the
 * side. Every straight run is therefore in empty space: no segment of it can
 * cross a node, whatever else is in those columns.
 */
function ChannelEdge({ sourceX, sourceY, targetX, targetY, markerEnd, style, label, data }: EdgeProps) {
  const y = typeof data?.channelY === 'number' ? data.channelY : sourceY + 40;
  const dropX = typeof data?.dropX === 'number' ? data.dropX : sourceX;
  const riseX = typeof data?.riseX === 'number' ? data.riseX : targetX;
  const r = 10;
  const toDrop = Math.sign(dropX - sourceX) || 1;
  const along = Math.sign(riseX - dropX) || 1;
  const toTarget = Math.sign(targetX - riseX) || 1;
  const d = [
    `M ${sourceX} ${sourceY}`,
    `L ${dropX - toDrop * r} ${sourceY}`,
    `Q ${dropX} ${sourceY} ${dropX} ${sourceY + r}`,
    `L ${dropX} ${y - r}`,
    `Q ${dropX} ${y} ${dropX + along * r} ${y}`,
    `L ${riseX - along * r} ${y}`,
    `Q ${riseX} ${y} ${riseX} ${y - r}`,
    `L ${riseX} ${targetY + r}`,
    `Q ${riseX} ${targetY} ${riseX + toTarget * r} ${targetY}`,
    `L ${targetX} ${targetY}`,
  ].join(' ');
  return (
    <>
      <path d={d} className="react-flow__edge-path" style={style} markerEnd={markerEnd} fill="none" />
      {label && (
        <EdgeLabelRenderer>
          <div
            style={{ position: 'absolute', transform: `translate(-50%, -50%) translate(${(dropX + riseX) / 2}px, ${y}px)` }}
            className="pointer-events-none rounded bg-ink px-1 text-[11px] text-text"
          >
            {label}
          </div>
        </EdgeLabelRenderer>
      )}
    </>
  );
}

const edgeTypes = { channel: ChannelEdge };

/** Where a channel edge runs vertically: inside the gap between two columns. */
const GUTTER = COLUMN_GAP / 2;

const EDGE_LOOK: Record<EdgeRole, { dash?: string; width: number; opacity: number }> = {
  direct: { width: 2, opacity: 0.95 },
  transitive: { dash: '7 5', width: 1.75, opacity: 0.9 },
  dependency: { dash: '2 5', width: 1.25, opacity: 0.55 },
};

function Legend() {
  return (
    <details className="max-w-[260px] rounded-md border border-line bg-panel/95 text-[11px] text-muted open:pb-2">
      <summary className="cursor-pointer px-2.5 py-1 font-semibold text-text">Legend</summary>
      <ul className="space-y-1 px-2.5">
        {(['change_required', 'potential_change', 'verify_only', 'unknown', 'unaffected'] as const).map((d) => (
          <li key={d}>
            <DispositionTag disposition={d} />
          </li>
        ))}
      </ul>
      <ul className="mt-2 space-y-1 px-2.5">
        <li className="flex items-center gap-2">
          <svg width="30" height="6" aria-hidden="true"><line x1="0" y1="3" x2="30" y2="3" stroke="var(--color-text)" strokeWidth="2" /></svg>
          Direct impact (first hop)
        </li>
        <li className="flex items-center gap-2">
          <svg width="30" height="6" aria-hidden="true"><line x1="0" y1="3" x2="30" y2="3" stroke="var(--color-text)" strokeWidth="1.75" strokeDasharray="7 5" /></svg>
          Transitive impact
        </li>
        <li className="flex items-center gap-2">
          <svg width="30" height="6" aria-hidden="true"><line x1="0" y1="3" x2="30" y2="3" stroke="var(--color-faint)" strokeWidth="1.25" strokeDasharray="2 5" /></svg>
          Dependency only, not an impact
        </li>
        <li>Arrows point along the relation, e.g. A imports B.</li>
        <li><span aria-hidden="true">◉</span> entry: where the change enters</li>
      </ul>
    </details>
  );
}

function ResetButton({ onReset }: { onReset: () => void }) {
  const flow = useReactFlow();
  const reduced = usePrefersReducedMotion();
  return (
    <button
      type="button"
      onClick={() => {
        onReset();
        void flow.fitView({ padding: 0.04, duration: reduced ? 0 : 250 });
      }}
      className="rounded border border-line bg-panel px-2.5 py-1 text-xs text-text hover:bg-raised"
      title="Fit the graph, clear filters and clear the selection"
    >
      Reset
    </button>
  );
}

function ImpactMap({ vm, state, dispatch }: PanelProps) {
  const report = vm.report!;
  // React Flow's `fitView` prop fits once. Re-fit whenever the pane changes size,
  // or the graph keeps a viewport that no longer matches the container (QA-01).
  const containerRef = useRef<HTMLDivElement>(null);
  const flow = useReactFlow();
  useFitOnResize(containerRef, () => void flow.fitView({ padding: 0.04 }));
  const layout = useMemo(() => layeredLayout(report.nodes, report.edges), [report]);

  /**
   * Edges that span two columns or more get a channel of their own under the
   * lanes. Ordered by id, so the same report always assigns the same channels.
   */
  const channels = useMemo(() => {
    const columnOf = (id: string) => Math.round((layout.positions.get(id)?.x ?? 0) / (NODE_WIDTH + COLUMN_GAP));
    const long = report.edges
      .filter((e) => layout.positions.has(e.source) && layout.positions.has(e.target))
      .filter((e) => Math.abs(columnOf(e.target) - columnOf(e.source)) >= 2)
      .map((e) => e.id)
      .sort();
    return {
      y: new Map(long.map((id, index) => [id, layout.height + 34 + index * 18])),
      depth: long.length === 0 ? 0 : 34 + long.length * 18,
    };
  }, [report, layout]);
  const selectedNode = state.selection?.type === 'node' ? state.selection.id : null;
  const running = vm.status === 'running';

  const nodes = useMemo(() => {
    const onSelect = (id: string) => dispatch({ type: 'select', selection: { type: 'node', id } });
    const lanes: LaneNodeType[] = layout.columns.map((col) => ({
      id: `lane-${col.id}`,
      type: 'lane',
      position: { x: col.x - 10, y: -40 },
      data: {
        label: col.label,
        count: vm.visibleNodes.filter((n) => layerOf(n) === col.id).length,
        width: NODE_WIDTH + 20,
        height: layout.height + 54 + channels.depth,
      },
      selectable: false,
      draggable: false,
      focusable: false,
      zIndex: -1,
    }));
    const impact: ImpactNodeType[] = vm.visibleNodes.map((node) => {
      const disposition = vm.dispositions.get(node.id) ?? 'unaffected';
      const lit = vm.highlight?.nodes.has(node.id);
      return {
        id: node.id,
        type: 'impact',
        position: layout.positions.get(node.id) ?? { x: 0, y: 0 },
        data: {
          node,
          disposition,
          assessing: running && disposition === 'unaffected',
          selected: selectedNode === node.id,
          emphasis: !vm.highlight ? 'normal' : lit ? 'lit' : 'dim',
          seed: vm.roles.seeds.has(node.id),
          onSelect,
        },
        draggable: false,
        selectable: false,
        focusable: false,
        // Non-selectable, non-draggable nodes get pointer-events: none from React Flow; the inner button needs clicks.
        style: { pointerEvents: 'all' },
      };
    });
    return [...lanes, ...impact];
  }, [layout, channels, vm, selectedNode, running, dispatch]);

  const edges = useMemo<Edge[]>(() => {
    return vm.visibleEdges.map((edge) => {
      const s = layout.positions.get(edge.source)!;
      const t = layout.positions.get(edge.target)!;
      const channelY = channels.y.get(edge.id);
      // A channel edge leaves and arrives from the side facing the way it
      // travels, so both vertical runs happen in a gutter rather than a column.
      const rightwards = s.x < t.x;
      const [sh, th] = channelY !== undefined
        ? rightwards ? ['r', 'l'] : ['l', 'r']
        : s.x < t.x ? ['r', 'l'] : s.x > t.x ? ['l', 'r'] : s.y < t.y ? ['b', 't'] : ['t', 'b'];
      const dropX = rightwards ? s.x + NODE_WIDTH + GUTTER : s.x - GUTTER;
      const riseX = rightwards ? t.x - GUTTER : t.x + NODE_WIDTH + GUTTER;
      const role = edgeRole(vm.roles, edge.id);
      const look = EDGE_LOOK[role];
      const lit = vm.highlight?.edges.has(edge.id) ?? false;
      const dim = vm.highlight !== null && !lit;
      const color = lit ? 'var(--color-text)' : role === 'dependency' ? 'var(--color-faint)' : 'var(--color-muted)';
      return {
        id: edge.id,
        source: edge.source,
        target: edge.target,
        sourceHandle: `${sh}-s`,
        targetHandle: `${th}-t`,
        type: channelY === undefined ? 'smoothstep' : 'channel',
        data: channelY === undefined ? undefined : { channelY, dropX, riseX },
        label: lit ? `${edge.relation.replace('_', ' ')} (${edge.provenance})` : undefined,
        labelStyle: { fontSize: 11 },
        labelBgPadding: [4, 2] as [number, number],
        markerEnd: { type: MarkerType.ArrowClosed, color, width: 14, height: 14 },
        style: {
          stroke: color,
          strokeWidth: lit ? look.width + 0.75 : look.width,
          strokeDasharray: look.dash,
          opacity: dim ? 0.15 : look.opacity,
        },
        zIndex: lit ? 2 : 0,
        selectable: false,
        focusable: false,
      };
    });
  }, [layout, vm, channels]);

  return (
    <div ref={containerRef} className="h-full w-full">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        edgeTypes={edgeTypes}
        fitView
        fitViewOptions={{ padding: 0.04 }}
        minZoom={0.3}
        maxZoom={2}
        nodesDraggable={false}
        nodesConnectable={false}
        nodesFocusable={false}
        edgesFocusable={false}
        elementsSelectable={false}
        aria-label="Impact graph"
        onPaneClick={() => state.selection && dispatch({ type: 'select', selection: null })}
      >
        <Panel position="top-left">
          <Legend />
        </Panel>
        <Panel position="top-right">
          <ResetButton
            onReset={() => {
              dispatch({ type: 'clear-filters' });
              dispatch({ type: 'select', selection: null });
            }}
          />
        </Panel>
        <Controls showInteractive={false} position="bottom-left" aria-label="Zoom and fit" />
      </ReactFlow>
    </div>
  );
}

function ImpactList({ vm, state, dispatch }: PanelProps) {
  const report = vm.report!;
  return (
    <div className="h-full overflow-y-auto px-4 pb-4">
      <table className="w-full border-collapse text-left text-xs">
        <caption className="sr-only">Impact graph as a list, grouped by layer</caption>
        <thead className="sticky top-0 bg-ink text-faint">
          <tr>
            <th scope="col" className="py-1.5 pr-3 font-medium">Item</th>
            <th scope="col" className="py-1.5 pr-3 font-medium">Kind</th>
            <th scope="col" className="py-1.5 pr-3 font-medium">Domain</th>
            <th scope="col" className="py-1.5 pr-3 font-medium">Disposition</th>
            <th scope="col" className="py-1.5 pr-3 font-medium">Depends on (in view)</th>
          </tr>
        </thead>
        {LAYERS.map((layer) => {
          const rows = vm.visibleNodes.filter((n) => layerOf(n) === layer.id);
          if (rows.length === 0) return null;
          return (
            <tbody key={layer.id}>
              <tr>
                <th scope="rowgroup" colSpan={5} className="pt-3 pb-1 text-[12px] font-semibold text-muted">
                  {layer.label}
                </th>
              </tr>
              {rows.map((node) => {
                const selected = state.selection?.type === 'node' && state.selection.id === node.id;
                const outgoing = vm.visibleEdges.filter((e) => e.source === node.id);
                return (
                  <tr key={node.id} className={`border-t border-line/60 ${selected ? 'bg-verify/10' : ''}`}>
                    <td className="py-1.5 pr-3">
                      <button
                        type="button"
                        aria-pressed={selected}
                        onClick={() => dispatch({ type: 'select', selection: { type: 'node', id: node.id } })}
                        className="text-left font-medium text-text hover:text-verify"
                      >
                        {node.label}
                      </button>
                      {vm.roles.seeds.has(node.id) && <span className="ml-1.5 text-faint">◉ entry</span>}
                    </td>
                    <td className="py-1.5 pr-3 text-muted">{KIND_LABEL[node.kind]}</td>
                    <td className="py-1.5 pr-3 font-mono text-muted">{node.domain}</td>
                    <td className="py-1.5 pr-3">
                      <DispositionTag disposition={vm.dispositions.get(node.id) ?? 'unaffected'} />
                    </td>
                    <td className="py-1.5 pr-3 text-muted">
                      {outgoing.length === 0
                        ? '—'
                        : outgoing
                            .map((e) => `${e.relation.replace('_', ' ')} ${report.nodes.find((n) => n.id === e.target)?.label ?? e.target}`)
                            .join('; ')}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          );
        })}
      </table>
    </div>
  );
}

export function GraphView(props: PanelProps) {
  const { vm, state, dispatch } = props;
  return (
    <div className="flex h-full flex-col">
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2">
        <FilterBar {...props} />
        <div role="group" aria-label="Graph presentation" className="flex rounded border border-line text-xs">
          {(['map', 'list'] as const).map((view) => (
            <button
              key={view}
              type="button"
              aria-pressed={state.graphView === view}
              onClick={() => dispatch({ type: 'graph-view', view })}
              className={`px-2.5 py-0.5 ${state.graphView === view ? 'bg-raised text-text' : 'text-muted hover:text-text'}`}
            >
              {view === 'map' ? 'Map' : 'List'}
            </button>
          ))}
        </div>
      </div>
      <div className="relative min-h-0 flex-1">
        {vm.visibleNodes.length === 0 && (
          <p className="absolute inset-x-0 top-16 z-10 text-center text-sm text-muted">
            {vm.status === 'running' ? 'Waiting for the first evidence…' : 'No items match these filters.'}
          </p>
        )}
        {state.graphView === 'map' ? (
          <ReactFlowProvider>
            <ImpactMap {...props} />
          </ReactFlowProvider>
        ) : (
          <ImpactList {...props} />
        )}
      </div>
    </div>
  );
}
