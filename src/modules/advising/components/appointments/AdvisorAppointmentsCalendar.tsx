// Calendar view of the advisor Appointments page: week navigation and the grid.
//
// The week controls follow the admin toolbar anatomy (square icon buttons, one outline
// action), and the grid lives inside a single card so the calendar reads like the rest
// of the product.

import {
  ArrowsClockwise as RefreshCw,
  CaretLeft as ChevronLeft,
  CaretRight as ChevronRight,
} from '@phosphor-icons/react';
import { InlineAlert } from '@/shared/components/ui/InlineAlert';
import { shiftWeek, weekLabel } from '../../../appointment/components/WeeklyCalendar';

interface AdvisorAppointmentsCalendarProps {
  weekAnchor: Date;
  onWeekAnchorChange: (updater: Date | ((prev: Date) => Date)) => void;
  isFetching: boolean;
  onRefresh: () => void;
  children: React.ReactNode;
}

const ICON_BUTTON_CLASS =
  'flex size-9 shrink-0 items-center justify-center rounded-md border border-line bg-white text-ink-secondary ' +
  'transition-colors hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 ' +
  'disabled:cursor-not-allowed disabled:opacity-60';

export function AdvisorAppointmentsCalendar({
  weekAnchor,
  onWeekAnchorChange,
  isFetching,
  onRefresh,
  children,
}: AdvisorAppointmentsCalendarProps) {
  return (
    <div className="flex flex-col">
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2.5 border-b border-line-soft bg-surface-page/50 px-4 py-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onRefresh}
            disabled={isFetching}
            aria-label="Refresh appointments"
            className={ICON_BUTTON_CLASS}
          >
            <RefreshCw className={isFetching ? 'size-4 animate-spin' : 'size-4'} aria-hidden />
          </button>
          <button
            type="button"
            onClick={() => onWeekAnchorChange((d) => shiftWeek(d, -1))}
            aria-label="Previous week"
            className={ICON_BUTTON_CLASS}
          >
            <ChevronLeft className="size-4" aria-hidden />
          </button>
          <span className="min-w-[170px] text-center text-[13px] font-semibold text-ink-primary">
            {weekLabel(weekAnchor)}
          </span>
          <button
            type="button"
            onClick={() => onWeekAnchorChange((d) => shiftWeek(d, 1))}
            aria-label="Next week"
            className={ICON_BUTTON_CLASS}
          >
            <ChevronRight className="size-4" aria-hidden />
          </button>
          <button
            type="button"
            onClick={() => onWeekAnchorChange(new Date())}
            className="inline-flex h-9 shrink-0 items-center rounded-md border border-line bg-white px-3.5 text-[13px] font-medium text-ink-secondary transition-colors hover:bg-surface-hover"
          >
            Today
          </button>
        </div>
      </div>

      {children}
    </div>
  );
}

/** Error banner of the calendar view. */
export function AdvisorAppointmentsError({ onRetry }: { onRetry: () => void }) {
  return (
    <InlineAlert tone="error" role="alert">
      Could not load your appointments.{' '}
      <button type="button" onClick={onRetry} className="font-semibold underline">
        Retry
      </button>
    </InlineAlert>
  );
}
