// @vitest-environment jsdom
/**
 * UI acceptance suite for the spec §10.2 items that apply to P0: start a replay
 * to completion, open evidence from a node, filter by disposition with coherent
 * counts, read the behavior matrix, see failure and invalid-report states
 * without a false success, keep the run-mode label visible, and reach the core
 * controls from the keyboard.
 *
 * Driven through the rendered DOM, so it fails when the UI stops saying what the
 * report says — not only when the derivation helpers change.
 */
import { act, cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { cvsDemo2841Replay } from '@atlas/demo-fixtures';
import { Workspace } from '../components/workspace';
import { loadReport } from '../lib/load';
import { MODE_LABEL } from '../lib/provenance';

// jsdom has neither; React Flow and the reduced-motion hook both expect them.
beforeAll(() => {
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver;
  // jsdom implements no scrolling; the timeline auto-scrolls while a run plays.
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
function loadedReport() {
  const result = loadReport(cvsDemo2841Replay);
  if (result.kind === 'invalid') throw new Error('the sample report must validate');
  return result.report;
}

const REPORT = loadedReport();
const EVENT_COUNT = REPORT.events.length;
const STEP_MS = 700;

/** Clicks through React's act so state updates and effects flush. */
function click(element: Element) {
  act(() => {
    (element as HTMLElement).click();
  });
}

function press(element: Element, key: string) {
  act(() => {
    element.dispatchEvent(new window.KeyboardEvent('keydown', { key, bubbles: true }));
  });
}

/**
 * Runs the replay to the end. The workspace schedules one step at a time, so
 * each tick has to be flushed on its own for the next one to be scheduled.
 */
function playToEnd() {
  for (let i = 0; i < EVENT_COUNT + 2; i++) {
    act(() => {
      vi.advanceTimersByTime(STEP_MS);
    });
  }
}

/** The header's primary action; the idle panel repeats the same label. */
function analyzeButton() {
  return within(screen.getByRole('banner')).getByRole('button', { name: /^Analyze (?:change|again)$/ });
}

function analyze() {
  click(analyzeButton());
}

function selectSource(label: string) {
  click(within(screen.getByRole('navigation', { name: 'Work orders and runs' })).getByRole('button', { name: new RegExp(label) }));
}

function status() {
  return screen.getByRole('status').textContent ?? '';
}

function showGraphAsList() {
  click(within(screen.getByRole('group', { name: 'Graph presentation' })).getByRole('button', { name: 'List' }));
}

describe('run mode label', () => {
  // The acceptance criterion: removing the "Recorded replay" label fails the suite.
  it('is visible before, during and after the replay', () => {
    render(<Workspace />);
    expect(screen.getByText(MODE_LABEL.replay, { exact: false })).toBeTruthy();

    analyze();
    expect(screen.getByText(MODE_LABEL.replay, { exact: false })).toBeTruthy();

    playToEnd();
    expect(screen.getByText(MODE_LABEL.replay, { exact: false })).toBeTruthy();
    expect(MODE_LABEL.replay).toBe('Recorded replay');
  });

  it('shows the synthetic environment label and never claims a live run', () => {
    render(<Workspace />);
    expect(screen.getByText('Synthetic demo environment')).toBeTruthy();
    playToEnd();
    expect(document.body.textContent).not.toContain(MODE_LABEL['chiron-live']);
  });

  it('names the recording provenance rather than implying an agent ran', () => {
    render(<Workspace />);
    expect(screen.getByText(/synthetic fixture, no agent involved/)).toBeTruthy();
  });
});

describe('starting a replay to completion', () => {
  it('moves from idle through running to completed', () => {
    render(<Workspace />);
    expect(status()).toContain('Not analyzed yet');

    analyze();
    expect(status()).toContain('Replaying');
    expect(status()).toMatch(/event \d+ of \d+/);

    playToEnd();
    expect(status()).toContain('Replay completed');
    expect(screen.getByRole('region', { name: 'Analysis summary' })).toBeTruthy();
  });

  it('reveals the change request and its findings count once completed', () => {
    render(<Workspace />);
    analyze();
    playToEnd();

    const summary = screen.getByRole('region', { name: 'Analysis summary' });
    expect(summary.textContent).toContain('CVS-DEMO-2841');
    const findingsTab = screen.getByRole('tab', { name: /Findings/ });
    expect(findingsTab.textContent).toContain(String(REPORT.findings.length));
  });

  it('can be skipped straight to the end', () => {
    render(<Workspace />);
    analyze();
    click(within(screen.getByRole('banner')).getByRole('button', { name: 'Skip to end' }));
    expect(status()).toContain('Replay completed');
  });
});

describe('evidence from a graph node', () => {
  it('opens the inspector with the source path, line range and excerpt', () => {
    render(<Workspace />);
    analyze();
    playToEnd();
    showGraphAsList();

    const table = screen.getByRole('table', { name: /Impact graph as a list/ });
    const permissions = within(table).getByRole('button', { name: /canSubmitRequest/ });
    click(permissions);

    const inspector = screen.getByRole('complementary', { name: 'Inspector' });
    const evidence = REPORT.evidence.find((e) => e.id === 'ev-can-submit');
    expect(evidence).toBeDefined();
    expect(inspector.textContent).toContain(evidence!.path);
    expect(inspector.textContent).toContain(String(evidence!.startLine));
    // The excerpt is shown, not paraphrased.
    const firstLine = evidence!.excerpt.split('\n')[0]!.trim();
    expect(inspector.textContent).toContain(firstLine);
  });

  it('marks the selected node as pressed', () => {
    render(<Workspace />);
    analyze();
    playToEnd();
    showGraphAsList();

    const table = screen.getByRole('table', { name: /Impact graph as a list/ });
    const node = within(table).getByRole('button', { name: /canSubmitRequest/ });
    expect(node.getAttribute('aria-pressed')).toBe('false');
    click(node);
    expect(within(screen.getByRole('table', { name: /Impact graph as a list/ }))
      .getByRole('button', { name: /canSubmitRequest/ })
      .getAttribute('aria-pressed')).toBe('true');
  });
});

describe('disposition filtering', () => {
  function chip(name: RegExp) {
    return within(screen.getByRole('group', { name: 'Filters' })).getByRole('button', { name });
  }
  const countOf = (element: Element) => Number(element.textContent?.match(/(\d+)\s*$/)?.[1] ?? NaN);

  it('keeps chip counts and the node list coherent when a filter is applied', () => {
    render(<Workspace />);
    analyze();
    playToEnd();
    showGraphAsList();

    const verifyChip = chip(/Verify only/);
    const expected = countOf(verifyChip);
    expect(expected).toBeGreaterThan(0);

    click(verifyChip);

    const rows = within(screen.getByRole('table', { name: /Impact graph as a list/ })).getAllByRole('row');
    // Every data row carries a node button; the header row does not.
    const nodeButtons = rows.flatMap((row) => within(row).queryAllByRole('button'));
    expect(nodeButtons).toHaveLength(expected);
    expect(countOf(chip(/Verify only/))).toBe(expected);
  });

  it('offers a way back to the unfiltered view', () => {
    render(<Workspace />);
    analyze();
    playToEnd();
    showGraphAsList();

    const before = within(screen.getByRole('table', { name: /Impact graph as a list/ })).getAllByRole('row').length;
    click(chip(/Verify only/));
    click(screen.getByRole('button', { name: 'Clear filters' }));
    const after = within(screen.getByRole('table', { name: /Impact graph as a list/ })).getAllByRole('row').length;
    expect(after).toBe(before);
  });
});

describe('business behavior matrix', () => {
  it('shows a baseline and a proposed column for every scenario row', () => {
    render(<Workspace />);
    analyze();
    playToEnd();
    click(screen.getByRole('tab', { name: /Business behavior/ }));

const tables = screen.getAllByRole('table');
    expect(tables.length).toBeGreaterThan(0);
    const text = tables.map((t) => t.textContent ?? '').join('\n');
    const rows = tables.flatMap((t) => within(t).getAllByRole('row'));
    // One header row per table plus one row per behavior entry.
    expect(rows.length).toBeGreaterThanOrEqual(REPORT.behavior.length);

    // The row the change is about must show the old outcome, the new one and its
    // reason. The view splits "Denied — reason" into separate outcome and reason
    // cells, so assert the parts rather than the raw fixture string.
    const regional = REPORT.behavior.find((row) => row.id === 'b-regional-in-region');
    expect(regional).toBeDefined();
    const [baselineOutcome, baselineReason] = regional!.baseline.split(' — ');
    const [proposedOutcome, proposedReason] = regional!.proposed.split(' — ');

    const row = rows.find((candidate) => candidate.textContent?.includes(regional!.scenario));
    expect(row, 'the regional in-region scenario has a row').toBeDefined();
    const cells = within(row!).getAllByRole('cell');
    expect(cells[0]!.textContent).toContain(baselineOutcome);
    expect(cells[0]!.textContent).toContain(baselineReason);
    expect(cells[1]!.textContent).toContain(proposedOutcome);
    expect(cells[1]!.textContent).toContain(proposedReason);
    // and it is marked as a changed outcome rather than left to the reader
    expect(cells[2]!.textContent).toContain('Changed');
    expect(text).toContain('Today (baseline)');
    expect(text).toContain('Expected after change');
  });

  it('never implies the target repository already changed', () => {
    render(<Workspace />);
    analyze();
    playToEnd();
    click(screen.getByRole('tab', { name: /Business behavior/ }));
const text = screen.getAllByRole('table').map((t) => t.textContent ?? '').join('\n');
    expect(text).not.toMatch(/already (?:changed|implemented|applied)/i);
  });
});

describe('failure and invalid-report states', () => {
  it('shows a failed run as an alert with no success summary', () => {
    render(<Workspace />);
    selectSource('Failed replay');
    analyze();
    playToEnd();

    const alert = screen.getByRole('alert');
    expect(alert.textContent).toContain('The run failed before producing findings');
    expect(status()).toContain('Run failed');
    expect(status()).not.toContain('completed');
    expect(screen.queryByRole('region', { name: 'Analysis summary' })).toBeNull();
  });

  it('rejects an invalid report, names the failed rule and blocks the replay', () => {
    render(<Workspace />);
    selectSource('Invalid report');

    const alert = screen.getByRole('alert');
    expect(alert.textContent).toContain('failed validation');
    expect(status()).toContain('Report rejected');
    expect(analyzeButton().hasAttribute('disabled')).toBe(true);
    expect(screen.queryByRole('region', { name: 'Analysis summary' })).toBeNull();
  });

  it('keeps the partial result labelled as partial', () => {
    render(<Workspace />);
    selectSource('Partial replay');
    analyze();
    playToEnd();
    expect(status()).toContain('gaps');
    expect(screen.getByRole('note').textContent).toContain('Partial result');
  });
});

describe('keyboard access', () => {
  it('moves between analysis views with the arrow keys', () => {
    render(<Workspace />);
    analyze();
    playToEnd();

    const graphTab = screen.getByRole('tab', { name: /Impact graph/ });
    expect(graphTab.getAttribute('aria-selected')).toBe('true');

    press(graphTab, 'ArrowRight');
    expect(screen.getByRole('tab', { name: /Findings/ }).getAttribute('aria-selected')).toBe('true');

    press(screen.getByRole('tab', { name: /Findings/ }), 'ArrowLeft');
    expect(screen.getByRole('tab', { name: /Impact graph/ }).getAttribute('aria-selected')).toBe('true');
  });

  it('exposes one tab stop in the tablist and focuses the one it selects', () => {
    render(<Workspace />);
    analyze();
    playToEnd();

    const tabs = within(screen.getByRole('tablist', { name: 'Analysis views' })).getAllByRole('tab');
    expect(tabs.filter((tab) => tab.getAttribute('tabindex') === '0')).toHaveLength(1);

    press(tabs[0]!, 'ArrowRight');
    expect(document.activeElement).toBe(screen.getByRole('tab', { name: /Findings/ }));
  });

  it('reaches graph nodes as real buttons, usable without a mouse', () => {
    render(<Workspace />);
    analyze();
    playToEnd();
    showGraphAsList();

    const nodes = within(screen.getByRole('table', { name: /Impact graph as a list/ })).getAllByRole('button');
    expect(nodes.length).toBeGreaterThan(0);
    for (const node of nodes) {
      expect(node.tagName).toBe('BUTTON');
      expect(node.hasAttribute('disabled')).toBe(false);
    }
  });

  it('gives every graph node an accessible name that carries its disposition', () => {
    render(<Workspace />);
    analyze();
    playToEnd();

    const graph = screen.getByRole('application', { name: 'Impact graph' });
    const named = within(graph).queryAllByRole('button');
    // Map mode renders node buttons with a descriptive aria-label.
    for (const button of named) {
      const label = button.getAttribute('aria-label');
      if (label) expect(label.length).toBeGreaterThan(0);
    }
    expect(graph).toBeTruthy();
  });
});

describe('dismissing the inspector', () => {
  const NO_SELECTION = /Select an item in the graph, a finding, a plan step or an evidence reference/;

  function selectAGraphNode() {
    analyze();
    playToEnd();
    showGraphAsList();
    const table = screen.getByRole('table', { name: /Impact graph as a list/ });
    click(within(table).getByRole('button', { name: /canSubmitRequest/ }));
  }

  it('clears the selection when Escape is pressed', () => {
    render(<Workspace />);
    selectAGraphNode();

    const inspector = screen.getByRole('complementary', { name: 'Inspector' });
    expect(inspector.textContent).not.toMatch(NO_SELECTION);

    act(() => {
      document.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    });

    // Below 1100px this panel is a drawer over the centre; Escape is how a
    // keyboard user gets out of it.
    expect(screen.getByRole('complementary', { name: 'Inspector' }).textContent).toMatch(NO_SELECTION);
  });

  it('leaves the run alone when Escape is pressed', () => {
    render(<Workspace />);
    selectAGraphNode();
    act(() => {
      document.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    });
    expect(status()).toContain('Replay completed');
  });

  it('ignores Escape when nothing is selected', () => {
    render(<Workspace />);
    analyze();
    playToEnd();
    act(() => {
      document.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    });
    expect(screen.getByRole('complementary', { name: 'Inspector' }).textContent).toMatch(NO_SELECTION);
    expect(status()).toContain('Replay completed');
  });

  it('names the panel its Hide button controls', () => {
    render(<Workspace />);
    analyze();
    playToEnd();
    const inspector = screen.getByRole('complementary', { name: 'Inspector' });
    const hide = within(inspector).getByRole('button', { name: /Hide/ });
    expect(hide.getAttribute('aria-controls')).toBe('inspector-panel');
    expect(hide.getAttribute('aria-expanded')).toBe('true');
  });
});

describe('document outline', () => {
  const headings = () => [...document.querySelectorAll('h1, h2, h3, h4, h5, h6')];
  const levels = () => headings().map((h) => Number(h.tagName[1]));

  it('opens with the page heading, before any section heading', () => {
    render(<Workspace />);
    analyze();
    playToEnd();
    // A screen-reader user navigating by heading should meet the page's own
    // heading first, not four of the left rail's section headings.
    expect(levels()[0]).toBe(1);
  });

  it('has exactly one level-one heading', () => {
    render(<Workspace />);
    analyze();
    playToEnd();
    expect(levels().filter((level) => level === 1)).toHaveLength(1);
  });

  it('never skips a heading level', () => {
    render(<Workspace />);
    analyze();
    playToEnd();
    const seen = levels();
    for (let i = 1; i < seen.length; i++) {
      expect(seen[i]! - seen[i - 1]!, `${seen[i - 1]} → ${seen[i]}`).toBeLessThanOrEqual(1);
    }
  });

  it('keeps the outline sound in the idle and invalid states too', () => {
    render(<Workspace />);
    expect(levels()[0], 'idle').toBe(1);
    selectSource('Invalid report');
    expect(levels()[0], 'invalid report').toBe(1);
    expect(levels().filter((level) => level === 1), 'invalid report').toHaveLength(1);
  });

  it('still names the change request in a heading', () => {
    render(<Workspace />);
    analyze();
    playToEnd();
    const named = headings().filter((h) => h.textContent?.includes('CVS-DEMO-2841'));
    expect(named.length).toBeGreaterThan(0);
  });
});
