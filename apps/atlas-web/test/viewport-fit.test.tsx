// @vitest-environment jsdom
/**
 * The spec §6.3 layout at 1440×900, asserted (WO-6EA9B2 AC8).
 *
 * jsdom runs no layout engine, so this does not rasterize the page. What it
 * does instead is resolve the workspace's own responsive class names at a
 * given viewport width — the same strings the browser resolves — and check the
 * grid they describe: all four regions on screen at 1440 wide, the inspector
 * in its own column rather than over the centre panel, the fixed tracks
 * leaving room for the flexible one, and nothing in the shell able to push the
 * page wider than the viewport.
 *
 * A regression that widens a rail past the width budget, raises the inspector
 * breakpoint above 1440 or drops `min-w-0` from a flexible region fails here.
 * Two things it cannot see, both recorded in docs/qa-report.md as observed in
 * the browser instead: a content overflow inside a column, and the graph's own
 * nodes, which React Flow places from a measured container.
 */
import { act, cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { cvsDemo2841Replay } from '@atlas/demo-fixtures';
import { Workspace } from '../components/workspace';
import { loadReport } from '../lib/load';
import { flexibleWidth, gridTracks, has, resolve, SPEC_VIEWPORT } from '../lib/viewport';

beforeAll(() => {
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver;
  Element.prototype.scrollTo ??= function scrollTo() {};
  Element.prototype.scrollIntoView ??= function scrollIntoView() {};
  window.matchMedia ??= ((query: string) =>
    ({
      matches: false,
      media: query,
      onchange: null,
      addListener() {},
      removeListener() {},
      addEventListener() {},
      removeEventListener() {},
      dispatchEvent: () => false,
    }) as unknown as MediaQueryList) as typeof window.matchMedia;
});

beforeEach(() => vi.useFakeTimers({ shouldAdvanceTime: true }));
afterEach(() => {
  vi.useRealTimers();
  cleanup();
});

function loadedReport() {
  const result = loadReport(cvsDemo2841Replay);
  if (result.kind === 'invalid') throw new Error('the sample report must validate');
  return result.report;
}

const EVENT_COUNT = loadedReport().events.length;
const STEP_MS = 700;

function click(element: Element) {
  act(() => {
    (element as HTMLElement).click();
  });
}

/** Plays the bundled replay to completion, so every region has content. */
function playToEnd() {
  click(within(screen.getByRole('banner')).getByRole('button', { name: /^Analyze change$/ }));
  for (let i = 0; i < EVENT_COUNT + 2; i++) {
    act(() => {
      vi.advanceTimersByTime(STEP_MS);
    });
  }
}

const sum = (widths: number[]) => widths.reduce((total, track) => total + track, 0);

/** The four §6.3 regions and the two shells that lay them out. */
function regions() {
  const rail = screen.getByRole('navigation', { name: 'Work orders and runs' });
  const panels = rail.parentElement;
  const shell = panels?.parentElement;
  if (!panels || !shell) throw new Error('the left rail must sit inside the panel grid inside the shell');
  return {
    shell,
    panels,
    rail,
    centre: screen.getByRole('main', { name: 'Investigation' }),
    inspector: screen.getByRole('complementary', { name: 'Inspector' }),
    timeline: screen.getByRole('region', { name: 'Run timeline' }),
    tabs: screen.getByRole('tablist', { name: 'Analysis views' }),
  };
}

describe('resolving responsive class names at a width', () => {
  const PANELS =
    'grid min-h-0 border-t border-line max-[760px]:grid-cols-1 ' +
    'grid-cols-[252px_minmax(0,1fr)_344px] max-[1100px]:grid-cols-[220px_minmax(0,1fr)]';

  it('takes the unprefixed utility above every max-width variant', () => {
    expect(resolve(PANELS, 1440, 'grid-cols')).toBe('252px_minmax(0,1fr)_344px');
  });

  it('lets the narrowest matching max-width variant win', () => {
    expect(resolve(PANELS, 1000, 'grid-cols')).toBe('220px_minmax(0,1fr)');
    expect(resolve(PANELS, 700, 'grid-cols')).toBe('1');
  });

  it('reports an unprefixed flag as in effect at every width', () => {
    expect(has(PANELS, 1440, 'min-h-0')).toBe(true);
    expect(has(PANELS, 375, 'min-h-0')).toBe(true);
  });

  it('reports a variant flag only below its breakpoint', () => {
    const inspector = 'border-l border-line max-[1100px]:fixed max-[1100px]:z-40';
    expect(has(inspector, 1440, 'fixed')).toBe(false);
    expect(has(inspector, 1100, 'fixed')).toBe(true);
    expect(has(inspector, 900, 'fixed')).toBe(true);
  });

  it('ignores a state variant, which no width makes apply', () => {
    expect(has('text-muted hover:text-text', 1440, 'text-text')).toBe(false);
  });

  it('refuses a width variant it cannot resolve, rather than guessing', () => {
    expect(() => resolve('lg:grid-cols-[1fr]', 1440, 'grid-cols')).toThrow(/lg/);
    expect(() => resolve('max-lg:grid-cols-[1fr]', 1440, 'grid-cols')).toThrow(/max-lg/);
  });

  it('reads the fixed, flexible and auto tracks of a grid template', () => {
    expect(gridTracks('252px_minmax(0,1fr)_344px')).toEqual({ fixed: [252, 344], flexible: 1, auto: 0 });
    expect(gridTracks('auto_minmax(0,1fr)_auto')).toEqual({ fixed: [], flexible: 1, auto: 2 });
  });

  it('refuses a track it cannot read, rather than scoring it as zero', () => {
    expect(() => gridTracks('1')).toThrow(/1/);
    expect(() => gridTracks('252px_33%')).toThrow(/33%/);
  });

  it('gives each flexible track what the fixed tracks leave', () => {
    expect(flexibleWidth({ fixed: [252, 344], flexible: 1, auto: 0 }, 1440)).toBe(844);
    expect(flexibleWidth({ fixed: [200, 200], flexible: 2, auto: 0 }, 1000)).toBe(300);
  });
});

describe('the §6.3 layout at 1440×900', () => {
  it('is the viewport the spec names', () => {
    expect(SPEC_VIEWPORT).toEqual({ width: 1440, height: 900 });
  });

  // The acceptance criterion. Widening a rail past the budget fails this.
  it('fits the graph, tabs, inspector and timeline without horizontal overflow', () => {
    render(<Workspace />);
    playToEnd();
    const { width } = SPEC_VIEWPORT;
    const { shell, panels, rail, centre, inspector, timeline, tabs } = regions();

    // All four regions are on screen, and the graph is one of them.
    for (const region of [rail, centre, inspector, timeline, tabs]) {
      expect(region.isConnected).toBe(true);
      expect(has(region.className, width, 'hidden')).toBe(false);
    }
    expect(within(centre).getByRole('group', { name: 'Graph presentation' }).isConnected).toBe(true);
    // React Flow puts the label on its wrapper and on its pane; both prove the
    // canvas is mounted. It draws no nodes here, because it places them from a
    // measured container and jsdom measures everything as zero — which is why
    // the nodes themselves are checked through the list view, in
    // workspace-ui.test.tsx, and by eye in the browser.
    expect(within(centre).getAllByLabelText('Impact graph').length).toBeGreaterThan(0);
    expect(within(centre).getByRole('button', { name: 'Fit View' }).isConnected).toBe(true);

    // The inspector holds its own column instead of covering the centre panel.
    expect(has(inspector.className, width, 'fixed')).toBe(false);
    expect(inspector.parentElement).toBe(panels);

    // Three columns, the centre one flexible, the two fixed ones fitting with
    // room to spare — the centre panel stays the widest of the three. Asserted
    // from the rendered template, so moving a rail by a few px is allowed and
    // a rail that no longer fits at 1440 is not.
    const tracks = gridTracks(resolve(panels.className, width, 'grid-cols') ?? '');
    expect(tracks.fixed).toHaveLength(2);
    expect(tracks.flexible).toBe(1);
    expect(tracks.auto).toBe(0);
    expect(sum(tracks.fixed)).toBeLessThan(width);
    expect(flexibleWidth(tracks, width)).toBeGreaterThan(Math.max(...tracks.fixed));

    // Nothing can push the page wider: the shell clips, and both flexible
    // regions may shrink below their content's natural width.
    expect(has(shell.className, width, 'overflow-hidden')).toBe(true);
    expect(has(shell.className, width, 'overflow-visible')).toBe(false);
    expect(has(centre.className, width, 'min-w-0')).toBe(true);
    expect(has(timeline.className, width, 'min-w-0')).toBe(true);
  });

  it('keeps the timeline on screen at 900 tall', () => {
    render(<Workspace />);
    playToEnd();
    const { height } = SPEC_VIEWPORT;
    const { shell, panels } = regions();

    // The shell is exactly the viewport tall, and asks for less than 900.
    expect(has(shell.className, SPEC_VIEWPORT.width, 'h-dvh')).toBe(true);
    const floor = resolve(shell.className, SPEC_VIEWPORT.width, 'min-h');
    expect(Number.parseInt(floor ?? '', 10)).toBeLessThanOrEqual(height);

    // Header and timeline take their own height; only the panel row flexes,
    // and it may shrink, so a tall centre panel cannot push the timeline off.
    expect(gridTracks(resolve(shell.className, SPEC_VIEWPORT.width, 'grid-rows') ?? '')).toEqual({
      fixed: [],
      flexible: 1,
      auto: 2,
    });
    expect(has(panels.className, SPEC_VIEWPORT.width, 'min-h-0')).toBe(true);
  });

  it('gives the centre panel more room when the inspector is collapsed', () => {
    render(<Workspace />);
    playToEnd();
    const { width } = SPEC_VIEWPORT;
    const open = gridTracks(resolve(regions().panels.className, width, 'grid-cols') ?? '');
    click(within(regions().inspector).getByRole('button', { name: 'Hide' }));
    const { panels, inspector } = regions();
    const collapsed = gridTracks(resolve(panels.className, width, 'grid-cols') ?? '');

    // The collapsed inspector is a strip, not a hidden panel: still three
    // columns, still on screen, and the width it gives up goes to the centre.
    expect(has(inspector.className, width, 'hidden')).toBe(false);
    expect(collapsed.fixed).toHaveLength(2);
    expect(collapsed.flexible).toBe(1);
    expect(sum(collapsed.fixed)).toBeLessThan(width);
    expect(flexibleWidth(collapsed, width)).toBeGreaterThan(flexibleWidth(open, width));
  });

  it('turns the inspector into a drawer only below the three-column breakpoint', () => {
    render(<Workspace />);
    playToEnd();
    const { inspector } = regions();

    // Proves 1440 is resolved as the three-column case, not by default.
    expect(has(inspector.className, 1099, 'fixed')).toBe(true);
    expect(has(inspector.className, 1101, 'fixed')).toBe(false);
    expect(has(inspector.className, SPEC_VIEWPORT.width, 'fixed')).toBe(false);
  });
});
