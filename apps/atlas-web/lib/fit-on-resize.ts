import { useEffect, useRef, type RefObject } from 'react';

/**
 * Calls `fit` whenever `target` changes size — but not for the size it already
 * has when observation starts.
 *
 * React Flow's `fitView` prop fits once, on the first render. Without this the
 * graph keeps that first viewport: resize the window and the nodes end up
 * outside the visible area while the summary still counts them as in view.
 */
export function useFitOnResize(target: RefObject<HTMLElement | null>, fit: () => void): void {
  // Kept in a ref so a new `fit` closure does not restart the observation and
  // make the next report look like the first one again.
  const fitRef = useRef(fit);
  fitRef.current = fit;

  useEffect(() => {
    const element = target.current;
    if (!element) return;

    let previous: { width: number; height: number } | null = null;

    const observer = new ResizeObserver((entries) => {
      const entry = entries.at(-1);
      if (!entry) return;
      const { width, height } = entry.contentRect;

      // A collapsed container carries no size worth fitting to; keep the last
      // real one so the next report is compared against it.
      if (width === 0 || height === 0) return;

      const changed = previous !== null && (previous.width !== width || previous.height !== height);
      previous = { width, height };
      if (changed) fitRef.current();
    });

    observer.observe(element);
    return () => observer.disconnect();
  }, [target]);
}
