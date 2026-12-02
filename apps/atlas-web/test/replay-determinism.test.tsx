// @vitest-environment jsdom
/**
 * Replay determinism (spec §10.1, §7.3): repeated runs must yield the same
 * report and the same event order. A demo that drifts between rehearsal and
 * presentation is worse than no demo.
 */
import { act, cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { cvsDemo2841Replay } from '@atlas/demo-fixtures';
import { loadReport } from '../lib/load';
import { buildReplayFrames, fullFrame, sortedEvents } from '../lib/replay';
import { Workspace } from '../components/workspace';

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

/** The bundled fixture is deliberately exported as `unknown`: the app must validate it. */
function loaded() {
  const result = loadReport(cvsDemo2841Replay);
  if (result.kind === 'invalid') throw new Error('the sample report must validate');
  return result.report;
}

const STEP_MS = 700;
const EVENT_COUNT = loaded().events.length;

/** Frames compare as plain arrays of sorted ids, so two runs can be diffed. */
const frameIds = (frames: ReturnType<typeof buildReplayFrames>) =>
  frames.map((frame) => ({
    evidence: [...frame.evidence].sort(),
    nodes: [...frame.nodes].sort(),
    edges: [...frame.edges].sort(),
    findings: [...frame.findings].sort(),
  }));

describe('the loaded report is stable', () => {
  it('validates to an identical report on repeated loads', () => {
    expect(loaded()).toEqual(loaded());
  });

  it('keeps its recorded provenance on every load', () => {
    for (const report of [loaded(), loaded()]) {
      expect(report.mode).toBe('replay');
      expect(report.originalMode).toBe('synthetic-fixture');
      expect(report.status).toBe('completed');
    }
  });
});

describe('event order', () => {
  // The acceptance criterion: two runs, identical ordered event lists.
  it('is identical across two runs', () => {
    const first = sortedEvents(loaded()).map((event) => event.id);
    const second = sortedEvents(loaded()).map((event) => event.id);
    expect(first).toEqual(second);
    expect(first).toHaveLength(EVENT_COUNT);
  });

  it('is ordered by sequence with no repeated sequence number', () => {
    const events = sortedEvents(loaded());
    const sequences = events.map((event) => event.sequence);
    expect(sequences).toEqual([...sequences].sort((a, b) => a - b));
    expect(new Set(sequences).size).toBe(sequences.length);
  });

  it('does not depend on the order the events happen to be stored in', () => {
    const report = loaded();
    const shuffled = { ...report, events: [...report.events].reverse() };
    expect(sortedEvents(shuffled).map((e) => e.id)).toEqual(sortedEvents(report).map((e) => e.id));
  });
});

describe('reveal frames', () => {
  it('are identical across two runs', () => {
    expect(frameIds(buildReplayFrames(loaded()))).toEqual(frameIds(buildReplayFrames(loaded())));
  });

  it('grow monotonically and end at the full report', () => {
    const frames = buildReplayFrames(loaded());
    expect(frames).toHaveLength(EVENT_COUNT);
    for (let i = 1; i < frames.length; i++) {
      for (const id of frames[i - 1]!.evidence) expect(frames[i]!.evidence.has(id)).toBe(true);
      for (const id of frames[i - 1]!.nodes) expect(frames[i]!.nodes.has(id)).toBe(true);
    }
    const last = frames.at(-1)!;
    const whole = fullFrame(loaded());
    expect([...last.nodes].sort()).toEqual([...whole.nodes].sort());
    expect([...last.findings].sort()).toEqual([...whole.findings].sort());
  });
});

describe('replaying twice in the running workspace', () => {
  function playToEnd() {
    for (let i = 0; i < EVENT_COUNT + 2; i++) {
      act(() => {
        vi.advanceTimersByTime(STEP_MS);
      });
    }
  }

  function headerButton(name: RegExp) {
    return within(screen.getByRole('banner')).getByRole('button', { name });
  }

  function runOnce() {
    act(() => {
      headerButton(/^Analyze (?:change|again)$/).click();
    });
    playToEnd();
    return screen.getByRole('region', { name: 'Run timeline' }).textContent ?? '';
  }

  it('produces the same timeline the second time', () => {
    render(<Workspace />);
    const first = runOnce();
    const second = runOnce();

    expect(screen.getByRole('status').textContent).toContain('Replay completed');
    expect(second).toBe(first);
    // and the timeline really did list the recorded stages
    for (const event of sortedEvents(loaded())) expect(first).toContain(event.stage);
  });

  it('reaches the same end state whether played out or skipped', () => {
    render(<Workspace />);
    const played = runOnce();

    cleanup();
    render(<Workspace />);
    act(() => {
      headerButton(/^Analyze change$/).click();
    });
    act(() => {
      within(screen.getByRole('banner')).getByRole('button', { name: 'Skip to end' }).click();
    });
    const skipped = screen.getByRole('region', { name: 'Run timeline' }).textContent ?? '';

    expect(skipped).toBe(played);
  });
});
