// Month calendar picker styled to match DateSelectorWeekStrip:
// each day tile shows its date, status dot and shift count so 50+ shifts/day never breaks the grid.

import { CaretLeft as ChevronLeft, CaretRight as ChevronRight } from '@phosphor-icons/react';
import { formatColumnDay, isToday, toDateKey } from '../../../../shared/lib/appointmentDate';
import type { AdvisorAppointment } from '../../../appointment/types/appointment';
import { cn } from '@/shared/lib/utils';

const WEEKDAYS = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'] as const;
const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
] as const;

const NAV_BTN_CLASS =
  'flex size-8 shrink-0 items-center justify-center rounded-md border border-line bg-white text-ink-muted ' +
  'transition-colors hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40';

const PICKER_CLASS =
  'h-8 rounded-md border border-line bg-white px-2 text-xs font-semibold text-ink-primary transition-colors ' +
  'hover:bg-surface-hover focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/15';

interface MonthViewProps {
  month: Date;
  byDay: Map<string, AdvisorAppointment[]>;
  selectedDateKey: string | null;
  totalCount: number;
  isLoading: boolean;
  onMonthChange: (next: Date) => void;
  onSelectDate: (key: string | null) => void;
}

export function AppointmentsMonthView({
  month,
  byDay,
  selectedDateKey,
  totalCount,
  isLoading,
  onMonthChange,
  onSelectDate,
}: MonthViewProps) {
  const year = month.getFullYear();
  const monthIdx = month.getMonth();
  const firstDayOffset = (new Date(year, monthIdx, 1).getDay() + 6) % 7;
  const daysInMonth = new Date(year, monthIdx + 1, 0).getDate();
  const baseYear = new Date().getFullYear();
  const years = Array.from({ length: 7 }, (_, i) => Math.min(baseYear, year) - 2 + i);

  const handleDateJump = (raw: string) => {
    if (!raw) return;
    const [y, m, d] = raw.split('-').map(Number);
    if (!y || !m || !d) return;
    onMonthChange(new Date(y, m - 1, 1));
    onSelectDate(raw);
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <button type="button" aria-label="Previous month" className={NAV_BTN_CLASS}
            onClick={() => { onSelectDate(null); onMonthChange(new Date(year, monthIdx - 1, 1)); }}>
            <ChevronLeft className="size-4" aria-hidden />
          </button>

          <select aria-label="Select month" value={monthIdx} className={PICKER_CLASS}
            onChange={(e) => { onSelectDate(null); onMonthChange(new Date(year, Number(e.target.value), 1)); }}>
            {MONTHS.map((label, idx) => <option key={label} value={idx}>{label}</option>)}
          </select>

          <select aria-label="Select year" value={year} className={cn(PICKER_CLASS, 'tabular-nums')}
            onChange={(e) => { onSelectDate(null); onMonthChange(new Date(Number(e.target.value), monthIdx, 1)); }}>
            {years.map((y) => <option key={y} value={y}>{y}</option>)}
          </select>

          <button type="button" aria-label="Next month" className={NAV_BTN_CLASS}
            onClick={() => { onSelectDate(null); onMonthChange(new Date(year, monthIdx + 1, 1)); }}>
            <ChevronRight className="size-4" aria-hidden />
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          <input type="date" aria-label="Jump to date" value={selectedDateKey ?? ''}
            onChange={(e) => handleDateJump(e.target.value)}
            className={cn(PICKER_CLASS, 'font-medium tabular-nums text-ink-secondary')} />
          <button
            type="button"
            onClick={() => {
              const now = new Date();
              onMonthChange(new Date(now.getFullYear(), now.getMonth(), 1));
              onSelectDate(toDateKey(now));
            }}
            className="h-8 rounded-md border border-line bg-white px-2.5 text-xs font-medium text-ink-secondary hover:bg-surface-hover"
          >
            Today
          </button>
        </div>
      </div>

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
                'flex min-h-[60px] flex-col items-center justify-center rounded-md border px-1 py-2 transition-colors',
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
    </div>
  );
}
