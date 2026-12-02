// @vitest-environment jsdom
/**
 * QA-01: the impact graph kept its first fit, so resizing the window left the
 * nodes outside the visible area while the summary still claimed them in view.
 */
import { renderHook } from '@testing-library/react';
import { useRef } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useFitOnResize } from '../lib/fit-on-resize';

/** A ResizeObserver whose callbacks the test fires by hand. */
class FakeResizeObserver {
  static instances: FakeResizeObserver[] = [];
  observed: Element[] = [];
  disconnected = false;
  constructor(readonly callback: ResizeObserverCallback) {
    FakeResizeObserver.instances.push(this);
  }
  observe(element: Element) {
    this.observed.push(element);
  }
  unobserve() {}
  disconnect() {
    this.disconnected = true;
  }
  /**
   * Reports a new size for the observed element, the way the browser would —
   * including delivering nothing once disconnected.
   */
  report(width: number, height: number) {
    if (this.disconnected) return;
    const entry = { contentRect: { width, height } } as ResizeObserverEntry;
    this.callback([entry], this as unknown as ResizeObserver);
  }
}

const latest = () => {
  const instance = FakeResizeObserver.instances.at(-1);
  if (!instance) throw new Error('nothing observed the container');
  return instance;
};

beforeEach(() => {
  FakeResizeObserver.instances = [];
  globalThis.ResizeObserver = FakeResizeObserver as unknown as typeof ResizeObserver;
});
afterEach(() => vi.restoreAllMocks());

function mount(fit: () => void) {
  return renderHook(() => {
    const ref = useRef<HTMLDivElement | null>(null);
    if (!ref.current) ref.current = document.createElement('div');
    useFitOnResize(ref, fit);
    return ref;
  });
}

describe('useFitOnResize', () => {
  it('observes the container it is given', () => {
    const { result } = mount(() => {});
    expect(latest().observed).toEqual([result.current.current]);
  });

  it('does not fit on the first observation', () => {
    const fit = vi.fn();
    mount(fit);
    // ResizeObserver reports the current size as soon as it starts observing;
    // the graph has already been fitted by then.
    latest().report(800, 600);
    expect(fit).not.toHaveBeenCalled();
  });

  it('fits when the container changes size', () => {
    const fit = vi.fn();
    mount(fit);
    latest().report(800, 600);
    latest().report(1440, 900);
    expect(fit).toHaveBeenCalledTimes(1);
  });

  it('fits again on each further change', () => {
    const fit = vi.fn();
    mount(fit);
    latest().report(800, 600);
    latest().report(1440, 900);
    latest().report(1100, 760);
    expect(fit).toHaveBeenCalledTimes(2);
  });

  it('ignores a report that repeats the current size', () => {
    const fit = vi.fn();
    mount(fit);
    latest().report(800, 600);
    latest().report(800, 600);
    expect(fit).not.toHaveBeenCalled();
  });

  it('ignores a collapsed container, which carries no size to fit to', () => {
    const fit = vi.fn();
    mount(fit);
    latest().report(800, 600);
    latest().report(0, 0);
    expect(fit).not.toHaveBeenCalled();
  });

  it('stops observing when unmounted', () => {
    const fit = vi.fn();
    const { unmount } = mount(fit);
    const observer = latest();
    observer.report(800, 600);
    unmount();
    expect(observer.disconnected).toBe(true);
    observer.report(1440, 900);
    expect(fit).not.toHaveBeenCalled();
  });
});
