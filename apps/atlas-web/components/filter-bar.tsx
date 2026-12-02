import { DISPOSITIONS, SEVERITIES, type Disposition, type Severity } from '@atlas/analysis-contracts';
import { DISPOSITION_META, DISPOSITION_ORDER } from '../lib/derive';
import { DISPOSITION_STYLE } from './tags';
import type { PanelProps } from './workspace';

function Chip({
  pressed,
  onToggle,
  children,
  activeClass,
}: {
  pressed: boolean;
  onToggle: () => void;
  children: React.ReactNode;
  activeClass: string;
}) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={onToggle}
      className={`rounded border px-2 py-0.5 text-xs ${pressed ? activeClass : 'border-line text-muted hover:text-text'}`}
    >
      {children}
    </button>
  );
}

/** Disposition chips (and severity chips for findings). Empty selection means "show all". */
export function FilterBar({ state, dispatch, vm, withSeverity = false }: PanelProps & { withSeverity?: boolean }) {
  const dispositionCount = (d: Disposition) =>
    withSeverity
      ? vm.revealedFindings.filter((f) => f.disposition === d).length
      : vm.report?.nodes.filter((n) => vm.frame.nodes.has(n.id) && vm.dispositions.get(n.id) === d).length ?? 0;
  const severityCount = (s: Severity) => vm.revealedFindings.filter((f) => f.severity === s).length;
  const active = state.dispositions.length + (withSeverity ? state.severities.length : 0);
  const order = DISPOSITION_ORDER.filter((d) => DISPOSITIONS.includes(d) && (withSeverity ? d !== 'unaffected' : true));
  return (
    <div role="group" aria-label="Filters" className="flex flex-wrap items-center gap-1.5">
      <span className="mr-0.5 text-xs text-faint">Disposition</span>
      {order.map((d) => {
        const style = DISPOSITION_STYLE[d];
        return (
          <Chip
            key={d}
            pressed={state.dispositions.includes(d)}
            onToggle={() => dispatch({ type: 'toggle-disposition', disposition: d })}
            activeClass={`${style.border} ${style.bg} ${style.text}`}
          >
            <span aria-hidden="true">{DISPOSITION_META[d].glyph} </span>
            {DISPOSITION_META[d].label} <span className="text-faint">{dispositionCount(d)}</span>
          </Chip>
        );
      })}
      {withSeverity && (
        <>
          <span className="mr-0.5 ml-2 text-xs text-faint">Severity</span>
          {SEVERITIES.map((s) => (
            <Chip
              key={s}
              pressed={state.severities.includes(s)}
              onToggle={() => dispatch({ type: 'toggle-severity', severity: s })}
              activeClass="border-verify bg-verify/12 text-text"
            >
              {s[0]!.toUpperCase() + s.slice(1)} <span className="text-faint">{severityCount(s)}</span>
            </Chip>
          ))}
        </>
      )}
      {active > 0 && (
        <button type="button" onClick={() => dispatch({ type: 'clear-filters' })} className="ml-1 text-xs text-verify hover:underline">
          Clear filters
        </button>
      )}
    </div>
  );
}
