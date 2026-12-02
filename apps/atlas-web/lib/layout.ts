import type { GraphEdge, GraphNode } from '@atlas/analysis-contracts';
import { LAYERS, layerOf, type LayerId } from './derive';

export const NODE_WIDTH = 176;
export const NODE_HEIGHT = 58;
/** Wide enough that edges between columns route in the gutter instead of over the boxes. */
export const COLUMN_GAP = 104;
export const ROW_GAP = 32;

/** Sweeps of the median heuristic. Four settles a graph this size; more changes nothing. */
const ORDER_SWEEPS = 4;

export interface LayoutResult {
  positions: Map<string, { x: number; y: number }>;
  columns: { id: LayerId; label: string; x: number; count: number }[];
  height: number;
}

function adjacency(edges: readonly GraphEdge[]): Map<string, string[]> {
  const near = new Map<string, string[]>();
  const push = (from: string, to: string) => {
    const list = near.get(from);
    if (list) list.push(to);
    else near.set(from, [to]);
  };
  for (const edge of edges) {
    push(edge.source, edge.target);
    push(edge.target, edge.source);
  }
  return near;
}

function median(values: number[]): number | undefined {
  if (values.length === 0) return undefined;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = sorted.length >> 1;
  return sorted.length % 2 === 1 ? sorted[mid]! : (sorted[mid - 1]! + sorted[mid]!) / 2;
}

/**
 * Orders the nodes inside each layer to reduce edge crossings — Sugiyama's
 * median heuristic, swept forwards and backwards.
 *
 * A node with no neighbour in the layer being read keeps its current index,
 * and ties break on that index, so the result depends only on the input order:
 * the same report always lays out identically, which the replay relies on.
 */
function reduceCrossings(byLayer: Map<LayerId, GraphNode[]>, edges: readonly GraphEdge[]): void {
  if (edges.length === 0) return;
  const near = adjacency(edges);
  const ids = LAYERS.map((layer) => layer.id);

  for (let sweep = 0; sweep < ORDER_SWEEPS; sweep += 1) {
    const forward = sweep % 2 === 0;
    const indexes = ids.map((_, index) => index);
    const steps = forward ? indexes.slice(1) : indexes.slice(0, -1).reverse();

    for (const index of steps) {
      const readId = ids[forward ? index - 1 : index + 1];
      const writeId = ids[index];
      if (readId === undefined || writeId === undefined) continue;
      const rank = new Map((byLayer.get(readId) ?? []).map((node, at) => [node.id, at] as const));
      const keyed = (byLayer.get(writeId) ?? []).map((node, at) => {
        const neighbours = (near.get(node.id) ?? [])
          .map((id) => rank.get(id))
          .filter((value): value is number => value !== undefined);
        return { node, at, key: median(neighbours) ?? at };
      });
      keyed.sort((a, b) => a.key - b.key || a.at - b.at);
      byLayer.set(
        writeId,
        keyed.map((entry) => entry.node),
      );
    }
  }
}

/**
 * Stable layered layout: one column per layer in spec §6.4 order, columns
 * vertically centred, and the nodes inside each column ordered to keep edges
 * from crossing. Positions depend only on the input, so re-renders and replays
 * never move a node.
 */
export function layeredLayout(nodes: readonly GraphNode[], edges: readonly GraphEdge[] = []): LayoutResult {
  const byLayer = new Map<LayerId, GraphNode[]>(LAYERS.map((l) => [l.id, []]));
  for (const node of nodes) byLayer.get(layerOf(node))?.push(node);
  reduceCrossings(byLayer, edges);
  const tallest = Math.max(1, ...[...byLayer.values()].map((list) => list.length));
  const height = tallest * NODE_HEIGHT + (tallest - 1) * ROW_GAP;

  const positions = new Map<string, { x: number; y: number }>();
  const columns = LAYERS.map((layer, column) => {
    const list = byLayer.get(layer.id) ?? [];
    const x = column * (NODE_WIDTH + COLUMN_GAP);
    const columnHeight = list.length * NODE_HEIGHT + Math.max(0, list.length - 1) * ROW_GAP;
    const top = (height - columnHeight) / 2;
    list.forEach((node, row) => positions.set(node.id, { x, y: top + row * (NODE_HEIGHT + ROW_GAP) }));
    return { id: layer.id, label: layer.label, x, count: list.length };
  });
  return { positions, columns, height };
}
