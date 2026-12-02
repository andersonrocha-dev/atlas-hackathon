import type { Certainty, Disposition, Severity } from '@atlas/analysis-contracts';
import { DISPOSITION_META } from '../lib/derive';

/** Disposition styling: colour + glyph + text, and a dashed outline for "unknown". */
export const DISPOSITION_STYLE: Record<Disposition, { text: string; border: string; bg: string; ring: string; bar: string }> = {
  change_required: { text: 'text-risk', border: 'border-risk', bg: 'bg-risk/12', ring: 'ring-risk', bar: 'bg-risk' },
  potential_change: { text: 'text-review', border: 'border-review', bg: 'bg-review/12', ring: 'ring-review', bar: 'bg-review' },
  verify_only: { text: 'text-verify', border: 'border-verify', bg: 'bg-verify/12', ring: 'ring-verify', bar: 'bg-verify' },
  unknown: { text: 'text-calm', border: 'border-calm border-dashed', bg: 'bg-calm/10', ring: 'ring-calm', bar: 'bg-calm' },
  unaffected: { text: 'text-faint', border: 'border-line', bg: 'bg-transparent', ring: 'ring-line', bar: 'bg-line' },
};

export function DispositionTag({ disposition, compact = false }: { disposition: Disposition; compact?: boolean }) {
  const meta = DISPOSITION_META[disposition];
  const style = DISPOSITION_STYLE[disposition];
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1 rounded border px-1.5 py-px text-[11px] leading-4 font-medium ${style.text} ${style.border} ${style.bg}`}
    >
      <span aria-hidden="true">{meta.glyph}</span>
      {compact ? <span className="sr-only">{meta.label}</span> : meta.label}
    </span>
  );
}

const SEVERITY_STYLE: Record<Severity, string> = {
  high: 'text-risk',
  medium: 'text-review',
  low: 'text-verify',
  info: 'text-calm',
};

export function SeverityTag({ severity }: { severity: Severity }) {
  return (
    <span className={`text-[11px] leading-4 font-semibold ${SEVERITY_STYLE[severity]}`}>
      {severity[0]!.toUpperCase() + severity.slice(1)} severity
    </span>
  );
}

const CERTAINTY_LABEL: Record<Certainty, string> = {
  confirmed: 'Confirmed by evidence',
  inferred: 'Inferred',
  unknown: 'Uncertain',
};

export function CertaintyTag({ certainty }: { certainty: Certainty }) {
  return <span className="text-[11px] leading-4 text-muted">{CERTAINTY_LABEL[certainty]}</span>;
}

export function SectionTitle({ children, count }: { children: React.ReactNode; count?: number }) {
  return (
    <h2 className="flex items-baseline gap-2 text-[13px] font-semibold text-text">
      {children}
      {count !== undefined && <span className="text-xs font-normal text-faint">{count}</span>}
    </h2>
  );
}
