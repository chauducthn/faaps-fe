// Header of one term in the "All terms" list: the strongest line on the page, so terms read as separate sections.
// A coloured edge says how the term stands: all passed, a course failed, being studied, or still ahead.
import type { ReactNode } from 'react';
import { cn } from '@/shared/lib/utils';

interface Props {
  label: string;
  passed: number;
  total: number;
  credits: number;
  failed: number;
  studying: number;
  /** Extra figures after the progress (Study Journey: term GPA and the roadmap's aim). */
  extra?: ReactNode;
}

export function TermHeaderBar({ label, passed, total, credits, failed, studying, extra }: Props) {
  const state =
    failed > 0
      ? { word: `${failed} to retake`, edge: 'bg-red-500', text: 'text-red-700' }
      : studying > 0
        ? { word: 'In progress', edge: 'bg-brand', text: 'text-brand-ink' }
        : total > 0 && passed === total
          ? { word: 'Completed', edge: 'bg-emerald-500', text: 'text-emerald-700' }
          : { word: 'Upcoming', edge: 'bg-ink-subtle', text: 'text-ink-muted' };
  const pct = total > 0 ? Math.round((passed / total) * 100) : 0;

  return (
    <div className="relative flex items-center justify-between gap-3 overflow-hidden rounded-lg bg-white py-2.5 pr-4 pl-5 shadow-2xs ring-1 ring-inset ring-line">
      <span className={cn('absolute inset-y-0 left-0 w-1', state.edge)} aria-hidden />
      <div className="flex min-w-0 items-baseline gap-2.5">
        <h3 className="truncate text-sm font-semibold tracking-tight text-ink-primary">{label}</h3>
        <span className={cn('shrink-0 text-[11px] font-medium', state.text)}>{state.word}</span>
      </div>
      <div className="flex shrink-0 items-center gap-3">
        {extra}
        <div
          className="hidden h-1.5 w-20 overflow-hidden rounded-full bg-line-soft sm:block"
          role="progressbar"
          aria-label={`${label} progress`}
          aria-valuenow={pct}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div className="h-full rounded-full bg-emerald-500" style={{ width: `${pct}%` }} />
        </div>
        <span className="font-mono text-[11px] tabular-nums text-ink-muted">
          {passed}/{total} passed · {credits} cr
        </span>
      </div>
    </div>
  );
}
