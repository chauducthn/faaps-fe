// Selected date summary bar: clean single-row date + relative label on left, live availability badge on right.

import type { ReactNode } from 'react';
import { formatColumnDay } from '../../../../shared/lib/appointmentDate';
import { relativeLabel } from './dateSelectorUtils';

interface DateSelectorSummaryProps {
  selected: Date;
  today: Date;
  selectedCount: number | null;
  headerRight?: ReactNode;
}

export function DateSelectorSummary({
  selected,
  today,
  selectedCount,
  headerRight,
}: DateSelectorSummaryProps) {
  const rel = relativeLabel(selected, today);

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line-soft pb-2.5">
      <div className="flex min-w-0 items-baseline gap-2">
        <p className="truncate text-[15px] font-semibold tracking-tight text-ink-primary">
          {formatColumnDay(selected)}, {selected.getFullYear()}
        </p>
        <span className="shrink-0 text-xs font-medium text-ink-muted">{rel}</span>
        {selectedCount != null && selectedCount > 0 && (
          <span className="inline-flex shrink-0 items-center gap-1.5 rounded-sm bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold tabular-nums text-emerald-700 ring-1 ring-inset ring-emerald-600/20">
            <span className="size-1.5 rounded-full bg-emerald-500" aria-hidden />
            {selectedCount} free
          </span>
        )}
        {selectedCount === 0 && (
          <span className="inline-flex shrink-0 items-center gap-1.5 rounded-sm bg-surface-page px-2 py-0.5 text-[11px] font-semibold text-ink-muted ring-1 ring-inset ring-line">
            <span className="size-1.5 rounded-full bg-ink-subtle" aria-hidden />
            Fully booked
          </span>
        )}
      </div>

      {headerRight}
    </div>
  );
}
