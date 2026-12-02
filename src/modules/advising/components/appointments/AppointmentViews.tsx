// Month calendar picker styled to match DateSelectorWeekStrip:
// each day tile shows its date, status dot and shift count so 50+ shifts/day never breaks the grid.

import type { ReactNode } from 'react';
import { formatColumnDay, isToday, toDateKey } from '../../../../shared/lib/appointmentDate';
import type { AdvisorAppointment } from '../../../appointment/types/appointment';
import { cn } from '@/shared/lib/utils';
import { MonthUpNextList, pickUpNext } from './MonthUpNextList';
import { MonthViewToolbar } from './MonthViewToolbar';

const WEEKDAYS = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'] as const;

interface MonthViewProps {
  month: Date;
  byDay: Map<string, AdvisorAppointment[]>;
  selectedDateKey: string | null;
  totalCount: number;
  isLoading: boolean;
  onMonthChange: (next: Date) => void;
  onSelectDate: (key: string | null) => void;
  /** Opens a session picked from the "Up next" list. */
  onSelectAppointment: (appointment: AdvisorAppointment) => void;
  headerEnd?: ReactNode;
}

export function AppointmentsMonthView({
  month,
  byDay,
  selectedDateKey,
  totalCount,
  isLoading,
  onMonthChange,
  onSelectDate,
  onSelectAppointment,
  headerEnd,
}: MonthViewProps) {
  const year = month.getFullYear();
  const monthIdx = month.getMonth();
  const firstDayOffset = (new Date(year, monthIdx, 1).getDay() + 6) % 7;
  const daysInMonth = new Date(year, monthIdx + 1, 0).getDate();
  const upNext = pickUpNext(byDay, Date.now());

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <MonthViewToolbar
        month={month}
        selectedDateKey={selectedDateKey}
        onMonthChange={onMonthChange}
        onSelectDate={onSelectDate}
        headerEnd={headerEnd}
      />

      <div className="grid grid-cols-7 gap-1.5">
        {WEEKDAYS.map((day, idx) => (
          <span
            key={day}
            className={cn(
              'py-1 text-center text-[10px] font-semibold uppercase tracking-[0.12em]',
              idx >= 5 ? 'text-brand-ink' : 'text-ink-subtle',
            )}
          >
            {day}
          </span>
        ))}
      </div>

      {/* Rows share the leftover height so the month fills the card instead of leaving a blank tail. */}
      <div className="mt-1.5 grid flex-1 auto-rows-[minmax(60px,1fr)] grid-cols-7 gap-1.5">
        {Array.from({ length: firstDayOffset }, (_, index) => (
          <span key={`pad-${index}`} />
        ))}

        {Array.from({ length: daysInMonth }, (_, index) => {
          const dayDate = new Date(year, monthIdx, index + 1);
          const key = toDateKey(dayDate);
          const matches = byDay.get(key) ?? [];
          const active = selectedDateKey === key;
          const today = isToday(dayDate);
          const hasPending = matches.some((i) => i.status === 'PENDING' || i.status === 'AWAITING_REPORT');
          const dotClass = active
            ? 'bg-white'
            : hasPending
              ? 'bg-amber-400'
              : matches.length > 0
                ? 'bg-emerald-500'
                : 'bg-line';

          return (
            <button
              key={key}
              type="button"
              aria-pressed={active}
              onClick={() => onSelectDate(active ? null : key)}
              title={`${formatColumnDay(dayDate)} – ${matches.length} ${matches.length === 1 ? 'shift' : 'shifts'}`}
              className={cn(
                'flex h-full min-h-[60px] flex-col items-center justify-center rounded-md border px-1 py-2 transition-colors',
                active
                  ? 'border-brand bg-brand text-white'
                  : 'border-line bg-white text-ink-muted hover:border-brand/40 hover:bg-brand-soft/40',
                !active && today && 'border-brand/50 ring-1 ring-brand/20',
              )}
            >
              <span
                className={cn(
                  'text-sm font-semibold leading-none tabular-nums',
                  active ? 'text-white' : 'text-ink-primary',
                )}
              >
                {index + 1}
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
                    {matches.length}
                  </span>
                )}
              </span>
            </button>
          );
        })}
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[10px] font-medium text-ink-subtle">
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

        <span className="text-xs tabular-nums text-ink-muted">
          {totalCount} {totalCount === 1 ? 'shift' : 'shifts'} this month
        </span>
      </div>

      <MonthUpNextList items={upNext} isLoading={isLoading} onSelect={onSelectAppointment} />
    </div>
  );
}
