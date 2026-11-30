// Selected date summary bar.

import { formatColumnDay } from '../../../../shared/lib/appointmentDate';
import { relativeLabel } from './dateSelectorUtils';
import { studentEyebrowClass, studentTagClass } from '@/shared/components/learning/studentStyles';

interface DateSelectorSummaryProps {
  selected: Date;
  today: Date;
  selectedCount: number | null;
}

export function DateSelectorSummary({
  selected,
  today,
  selectedCount,
}: DateSelectorSummaryProps) {
  return (
    <div className="mt-2.5 flex items-center justify-between gap-2 border-b border-line-soft pb-2.5">
      <div className="min-w-0">
        <p className={studentEyebrowClass}>
          {relativeLabel(selected, today)}
          {selectedCount != null && selectedCount > 0 && (
            <span
              className={`${studentTagClass} ml-1.5 bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-600/15`}
            >
              {selectedCount} free
            </span>
          )}
          {selectedCount === 0 && (
            <span
              className={`${studentTagClass} ml-1.5 bg-surface-page text-ink-muted ring-1 ring-inset ring-line`}
            >
              Fully booked
            </span>
          )}
        </p>
        <p className="truncate text-[13px] font-semibold text-ink-primary">{formatColumnDay(selected)}</p>
      </div>
    </div>
  );
}
