import type { GraphNode } from '@atlas/analysis-contracts';
import { LAYERS, layerOf, type LayerId } from './derive';

export const NODE_WIDTH = 176;
export const NODE_HEIGHT = 58;
export const COLUMN_GAP = 40;
export const ROW_GAP = 22;

export interface LayoutResult {
  positions: Map<string, { x: number; y: number }>;
  columns: { id: LayerId; label: string; x: number; count: number }[];
  height: number;
}

/**
 * Stable layered layout: one column per layer in spec §6.4 order, nodes in
 * report order within a column, columns vertically centred. Positions depend
 * only on the input order, so re-renders and replays never move nodes.
 */
export function layeredLayout(nodes: readonly GraphNode[]): LayoutResult {
  const byLayer = new Map<LayerId, GraphNode[]>(LAYERS.map((l) => [l.id, []]));
  for (const node of nodes) byLayer.get(layerOf(node))?.push(node);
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
