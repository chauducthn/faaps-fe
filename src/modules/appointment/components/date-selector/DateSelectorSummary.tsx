// Selected date summary bar and previous/next day stepper buttons.

import { CaretLeft as ChevronLeft, CaretRight as ChevronRight } from '@phosphor-icons/react';
import { formatColumnDay } from '../../../../shared/lib/appointmentDate';
import { relativeLabel } from './dateSelectorUtils';
import { studentEyebrowClass, studentTagClass } from '@/shared/components/learning/studentStyles';

interface DateSelectorSummaryProps {
  selected: Date;
  today: Date;
  selectedCount: number | null;
  canPrevDay: boolean;
  canNextDay: boolean;
  onPrevDay: () => void;
  onNextDay: () => void;
}

export function DateSelectorSummary({
  selected,
  today,
  selectedCount,
  canPrevDay,
  canNextDay,
  onPrevDay,
  onNextDay,
}: DateSelectorSummaryProps) {
  return (
    <div className="mt-3 flex items-center justify-between gap-2 border-t border-line-soft pt-3">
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
      <div className="flex shrink-0 items-center gap-1">
        <button
          type="button"
          onClick={onPrevDay}
          disabled={!canPrevDay}
          aria-label="Previous day"
          className="flex size-7 items-center justify-center rounded-md border border-line text-ink-muted transition-colors hover:bg-surface-hover disabled:cursor-not-allowed disabled:opacity-30"
        >
          <ChevronLeft className="size-4" aria-hidden />
        </button>
        <button
          type="button"
          onClick={onNextDay}
          disabled={!canNextDay}
          aria-label="Next day"
          className="flex size-7 items-center justify-center rounded-md border border-line text-ink-muted transition-colors hover:bg-surface-hover disabled:cursor-not-allowed disabled:opacity-30"
        >
          <ChevronRight className="size-4" aria-hidden />
        </button>
      </div>
    </div>
  );
}
