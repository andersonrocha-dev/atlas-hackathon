/**
 * Resolving the workspace's responsive class names at a viewport width.
 *
 * The §6.3 layout is declared in Tailwind utilities on the components
 * themselves — `grid-cols-[252px_minmax(0,1fr)_344px]` and its `max-[Npx]:`
 * variants. Tailwind needs those strings literal to emit the CSS, so they
 * cannot be generated from constants; this module reads them back instead, and
 * a test can then assert what the grid resolves to at a given width without
 * duplicating a single number.
 *
 * It models the subset the workspace uses — unprefixed utilities and
 * `min-[Npx]:` / `max-[Npx]:` variants — and throws on anything else that
 * looks width-related, because answering from a half-understood class list
 * would be worse than failing.
 */

export interface Viewport {
  width: number;
  height: number;
}

/** The viewport spec §6.3 specifies the layout at, and WO-6EA9B2 AC8 asserts. */
export const SPEC_VIEWPORT: Viewport = { width: 1440, height: 900 };

export interface GridTracks {
  /** Declared px widths, in order of appearance. */
  fixed: number[];
  /** Tracks that share the remaining space (`1fr` or `minmax(0,1fr)`). */
  flexible: number;
  /** Tracks sized by their content (`auto`, `min-content`, `max-content`). */
  auto: number;
}

const WIDTH_VARIANT = /^(min|max)-\[(\d+)px\]$/;
/** Width-shaped variants this module does not resolve, including the named breakpoints. */
const WIDTH_SHAPED = /^(?:min|max)-|^(?:sm|md|lg|xl|2xl)$/;

interface Applied {
  utility: string;
  /** Position in the cascade; for one base utility the highest wins. */
  order: number;
}

/**
 * The utilities a className puts in effect at `width`, each placed in
 * Tailwind's cascade: unprefixed first, then `min-width` ascending, then
 * `max-width` descending — so the narrowest matching max-width variant is last
 * and wins. State variants (`hover:`, `focus:`) are never in effect at rest.
 */
function appliedAt(className: string, width: number): Applied[] {
  const applied: Applied[] = [];
  for (const token of className.split(/\s+/).filter(Boolean)) {
    const parts = token.split(':');
    const utility = parts.pop() as string;
    let order = 0;
    let applies = true;
    for (const variant of parts) {
      const match = WIDTH_VARIANT.exec(variant);
      if (!match) {
        if (WIDTH_SHAPED.test(variant)) {
          throw new Error(`viewport: cannot resolve the width variant "${variant}" in "${token}"`);
        }
        applies = false;
        break;
      }
      const bound = Number.parseInt(match[2] as string, 10);
      if (match[1] === 'max') {
        if (width > bound) {
          applies = false;
          break;
        }
        order = Math.max(order, 10_000_000 - bound);
      } else {
        if (width < bound) {
          applies = false;
          break;
        }
        order = Math.max(order, bound);
      }
    }
    if (applies) applied.push({ utility, order });
  }
  return applied;
}

function unbracket(value: string): string {
  return value.startsWith('[') && value.endsWith(']') ? value.slice(1, -1) : value;
}

/**
 * The value `base` resolves to at `width`, with any arbitrary-value brackets
 * stripped, or undefined when the className sets it at no matching width.
 * Throws when two utilities share the base at the same point in the cascade,
 * which means `base` names more than one property.
 */
export function resolve(className: string, width: number, base: string): string | undefined {
  const prefix = `${base}-`;
  const candidates = appliedAt(className, width).filter((applied) => applied.utility.startsWith(prefix));
  if (candidates.length === 0) return undefined;
  const best = Math.max(...candidates.map((candidate) => candidate.order));
  const winners = [...new Set(candidates.filter((c) => c.order === best).map((c) => c.utility))];
  if (winners.length > 1) {
    throw new Error(`viewport: "${base}" is ambiguous at ${width}px: ${winners.join(', ')}`);
  }
  return unbracket((winners[0] as string).slice(prefix.length));
}

/** Whether `utility`, exactly as written, is in effect at `width`. */
export function has(className: string, width: number, utility: string): boolean {
  return appliedAt(className, width).some((applied) => applied.utility === utility);
}

const FIXED_TRACK = /^(\d+(?:\.\d+)?)px$/;
const FLEXIBLE_TRACK = /^(?:minmax\(0,\s*1fr\)|1fr)$/;
const AUTO_TRACKS = new Set(['auto', 'min-content', 'max-content']);

/** The tracks of a `grid-cols` / `grid-rows` template value. */
export function gridTracks(template: string): GridTracks {
  const parts = template.split('_').filter(Boolean);
  if (parts.length === 0) throw new Error('viewport: empty grid template');
  const tracks: GridTracks = { fixed: [], flexible: 0, auto: 0 };
  for (const part of parts) {
    const fixed = FIXED_TRACK.exec(part);
    if (fixed) tracks.fixed.push(Number.parseFloat(fixed[1] as string));
    else if (FLEXIBLE_TRACK.test(part)) tracks.flexible += 1;
    else if (AUTO_TRACKS.has(part)) tracks.auto += 1;
    else throw new Error(`viewport: cannot read the grid track "${part}" in "${template}"`);
  }
  return tracks;
}

/**
 * What each flexible track gets once the fixed tracks are placed. Content-sized
 * tracks are not counted, so this is an upper bound on a template that has any.
 */
export function flexibleWidth(tracks: GridTracks, width: number): number {
  if (tracks.flexible === 0) return 0;
  const fixed = tracks.fixed.reduce((sum, track) => sum + track, 0);
  return (width - fixed) / tracks.flexible;
}
