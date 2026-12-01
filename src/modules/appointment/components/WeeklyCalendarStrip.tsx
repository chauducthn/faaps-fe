// Seven-day week strip matching DateSelectorWeekStrip, showing shift counts and status dots.

import { CaretLeft as ChevronLeft, CaretRight as ChevronRight } from '@phosphor-icons/react';
import { formatColumnDay, isToday, toDateKey } from '../../../shared/lib/appointmentDate';
import type { AdvisorAppointment } from '../types/appointment';
import { cn } from '@/shared/lib/utils';

const WEEKDAY_SHORT = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'] as const;

const NAV_BTN_CLASS =
  'flex size-7 shrink-0 items-center justify-center rounded-md border border-line text-ink-muted ' +
  'transition-colors hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40';

interface WeeklyCalendarStripProps {
  days: Date[];
  byDay: Map<string, AdvisorAppointment[]>;
  activeFocusKey: string | null;
  totalCount: number;
  isLoading: boolean;
  onSelectDay: (key: string | null) => void;
  onPrevWeek?: () => void;
  onNextWeek?: () => void;
}

export function WeeklyCalendarStrip({
  days,
  byDay,
  activeFocusKey,
  totalCount,
  isLoading,
  onSelectDay,
  onPrevWeek,
  onNextWeek,
}: WeeklyCalendarStripProps) {
  return (
    <div>
      <div className="flex items-center gap-1.5">
        {onPrevWeek ? (
          <button type="button" onClick={onPrevWeek} aria-label="Previous week" className={NAV_BTN_CLASS}>
            <ChevronLeft className="size-4" aria-hidden />
          </button>
        ) : null}

        <div className="grid flex-1 grid-cols-7 gap-1.5">
          {days.map((day) => {
            const key = toDateKey(day);
            const items = byDay.get(key) ?? [];
            const active = activeFocusKey === key;
            const today = isToday(day);
            const weekend = day.getDay() === 0 || day.getDay() === 6;
            const hasPending = items.some((i) => i.status === 'PENDING' || i.status === 'AWAITING_REPORT');
            const dotClass = active
              ? 'bg-white'
              : hasPending
                ? 'bg-amber-400'
                : items.length > 0
                  ? 'bg-emerald-500'
                  : 'bg-line';

            return (
              <button
                key={key}
                type="button"
                aria-pressed={active}
                onClick={() => onSelectDay(active ? null : key)}
                title={`${formatColumnDay(day)} – ${items.length} ${items.length === 1 ? 'shift' : 'shifts'}`}
                className={cn(
                  'flex min-w-0 flex-col items-center rounded-md border px-0.5 py-2 transition-colors',
                  active
                    ? 'border-brand bg-brand text-white'
                    : 'border-line bg-white text-ink-muted hover:border-brand/40 hover:bg-brand-soft/40',
                  !active && today && 'border-brand/50 ring-1 ring-brand/20',
                )}
              >
                <span
                  className={cn(
                    'text-[10px] font-semibold uppercase',
                    active ? 'text-white/85' : weekend ? 'text-brand-ink' : 'text-ink-subtle',
                  )}
                >
                  {WEEKDAY_SHORT[day.getDay()]}
                </span>
                <span
                  className={cn(
                    'mt-0.5 text-base font-semibold leading-none tabular-nums',
                    active ? 'text-white' : 'text-ink-primary',
                  )}
                >
                  {day.getDate()}
                </span>
                <span
                  className={cn(
                    'mt-1.5 flex h-3.5 items-center text-[10px] font-semibold leading-none tabular-nums',
                    active ? 'text-white/95' : today ? 'text-brand-ink' : 'text-ink-subtle',
                  )}
                >
                  {isLoading ? (
                    <span className="inline-block size-1 animate-pulse rounded-full bg-line" />
                  ) : (
                    <span className="inline-flex items-center gap-1">
                      <span className={cn('inline-block size-1.5 rounded-full', dotClass)} />
                      {items.length}
                    </span>
                  )}
                </span>
              </button>
            );
          })}
        </div>

        {onNextWeek ? (
          <button type="button" onClick={onNextWeek} aria-label="Next week" className={NAV_BTN_CLASS}>
            <ChevronRight className="size-4" aria-hidden />
          </button>
        ) : null}
      </div>

      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-[10px] font-medium text-ink-subtle">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="inline-flex items-center gap-1">
            <span className="inline-block size-1.5 rounded-full bg-emerald-500" /> Scheduled
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="inline-block size-1.5 rounded-full bg-amber-400" /> Pending
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="inline-block size-1.5 rounded-full bg-line" /> Free
          </span>
        </div>

        <div className="flex items-center gap-2 text-xs text-ink-muted">
          <span className="tabular-nums">
            {totalCount} {totalCount === 1 ? 'shift' : 'shifts'} this week
          </span>
          {activeFocusKey ? (
            <button
              type="button"
              onClick={() => onSelectDay(null)}
              className="font-semibold text-brand hover:text-brand-hover"
            >
              Show all week
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
}
