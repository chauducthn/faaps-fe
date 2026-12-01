// Compact shift row and day-section renderer for WeeklyCalendar.
// Designed to stay scannable even when an advisor has 50+ shifts in a single day.

import { CaretDown, CaretUp } from '@phosphor-icons/react';
import { formatIsoTime, isToday } from '../../../shared/lib/appointmentDate';
import { BookingStatusBadge } from './AppointmentBits';
import type { AdvisorAppointment } from '../types/appointment';
import { cn } from '@/shared/lib/utils';

export type DayPeriod = 'ALL' | 'MORNING' | 'AFTERNOON' | 'EVENING';

const PERIODS: { key: Exclude<DayPeriod, 'ALL'>; label: string; match: (hour: number) => boolean }[] = [
  { key: 'MORNING', label: 'Morning · < 12:00', match: (h) => h < 12 },
  { key: 'AFTERNOON', label: 'Afternoon · 12:00 – 17:00', match: (h) => h >= 12 && h < 17 },
  { key: 'EVENING', label: 'Evening · 17:00+', match: (h) => h >= 17 },
];

const STATUS_BORDER: Record<AdvisorAppointment['status'], string> = {
  PENDING: 'border-l-amber-400', ACCEPTED: 'border-l-emerald-500', EXPIRED: 'border-l-ink-subtle/50',
  AWAITING_REPORT: 'border-l-amber-400', REJECTED: 'border-l-red-500', CANCELLED: 'border-l-ink-subtle/50',
  COMPLETED: 'border-l-ink-subtle/50', NO_SHOW: 'border-l-red-500',
};

const STATUS_BG: Record<AdvisorAppointment['status'], string> = {
  PENDING: 'bg-amber-50/50 hover:bg-amber-50', ACCEPTED: 'bg-emerald-50/40 hover:bg-emerald-50/80',
  EXPIRED: 'bg-surface-page/70 hover:bg-surface-hover', AWAITING_REPORT: 'bg-amber-50/50 hover:bg-amber-50',
  REJECTED: 'bg-red-50/50 hover:bg-red-50', CANCELLED: 'bg-surface-page/70 hover:bg-surface-hover',
  COMPLETED: 'bg-surface-page/70 hover:bg-surface-hover', NO_SHOW: 'bg-red-50/50 hover:bg-red-50',
};

export function getPeriod(iso: string): Exclude<DayPeriod, 'ALL'> {
  const hour = new Date(iso).getHours();
  if (hour < 12) return 'MORNING';
  if (hour < 17) return 'AFTERNOON';
  return 'EVENING';
}

function ShiftRow({ appointment, onSelect }: { appointment: AdvisorAppointment; onSelect: (a: AdvisorAppointment) => void }) {
  return (
    <button
      type="button"
      onClick={() => onSelect(appointment)}
      className={cn(
        'flex w-full items-center gap-2.5 rounded-md border border-line border-l-[3px] px-2.5 py-2 text-left transition-colors',
        STATUS_BG[appointment.status],
        STATUS_BORDER[appointment.status],
      )}
    >
      <div className="w-[82px] shrink-0 text-[12px] font-semibold tabular-nums text-ink-primary">
        {formatIsoTime(appointment.startTime)}
        {appointment.endTime ? (
          <span className="font-normal text-ink-subtle"> – {formatIsoTime(appointment.endTime)}</span>
        ) : null}
      </div>

      <div className="min-w-0 flex-1">
        <p className="truncate text-[12px] font-semibold text-ink-primary">{appointment.studentName ?? '—'}</p>
        {appointment.reason ? (
          <p className="truncate text-[11px] text-ink-muted">{appointment.reason}</p>
        ) : null}
      </div>

      <div className="flex shrink-0 items-center gap-1.5">
        {appointment.consultationMode ? (
          <span className="hidden rounded-sm border border-line bg-white px-1.5 py-0.5 text-[10px] font-medium text-ink-muted sm:inline">
            {appointment.consultationMode}
          </span>
        ) : null}
        <BookingStatusBadge status={appointment.status} />
      </div>
    </button>
  );
}

interface DaySectionProps {
  day: Date;
  items: AdvisorAppointment[];
  focused: boolean;
  expanded: boolean;
  singleColumn?: boolean;
  onToggleExpand: () => void;
  onFocusDay: () => void;
  onSelect: (appointment: AdvisorAppointment) => void;
}

const PREVIEW_LIMIT = 8;

export function WeeklyCalendarDaySection({
  day, items, focused, expanded, singleColumn = false, onToggleExpand, onFocusDay, onSelect,
}: DaySectionProps) {
  const gridClass = singleColumn ? 'grid grid-cols-1 gap-1.5' : 'grid grid-cols-1 gap-1.5 2xl:grid-cols-2';
  const today = isToday(day);
  const pendingCount = items.filter((i) => i.status === 'PENDING' || i.status === 'AWAITING_REPORT').length;
  const showAll = focused || expanded || items.length <= PREVIEW_LIMIT;
  const visible = showAll ? items : items.slice(0, PREVIEW_LIMIT);
  const hiddenCount = items.length - visible.length;
  const groupByPeriod = showAll && items.length > 6;

  return (
    <section className="overflow-hidden rounded-lg border border-line bg-white">
      <header
        className={cn(
          'flex flex-wrap items-center justify-between gap-2 border-b border-line-soft px-3.5 py-2',
          today ? 'bg-brand-soft/40' : 'bg-surface-page/60',
        )}
      >
        <div className="flex items-center gap-2">
          <span className={cn('text-[13px] font-semibold', today ? 'text-brand-ink' : 'text-ink-primary')}>
            {day.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}
          </span>
          {today ? (
            <span className="rounded-sm bg-brand px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-white">
              Today
            </span>
          ) : null}
          <span className="rounded-sm border border-line bg-white px-1.5 py-0.5 text-[11px] font-semibold tabular-nums text-ink-secondary">
            {items.length} {items.length === 1 ? 'shift' : 'shifts'}
          </span>
          {pendingCount > 0 ? (
            <span
              className={
                'rounded-sm bg-amber-50 px-1.5 py-0.5 text-[11px] font-medium ' +
                'tabular-nums text-amber-800 ring-1 ring-inset ring-amber-200'
              }
            >
              {pendingCount} pending
            </span>
          ) : null}
        </div>

        {!focused && items.length > PREVIEW_LIMIT ? (
          <button
            type="button"
            onClick={onFocusDay}
            className="text-xs font-semibold text-brand transition-colors hover:text-brand-hover"
          >
            Focus day
          </button>
        ) : null}
      </header>

      <div className="p-2.5">
        {groupByPeriod ? (
          <div className="space-y-3">
            {PERIODS.map((period) => {
              const bucket = visible.filter((item) => period.match(new Date(item.startTime).getHours()));
              if (bucket.length === 0) return null;
              return (
                <div key={period.key}>
                  <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-subtle">
                    {period.label} ({bucket.length})
                  </p>
                  <div className={gridClass}>
                    {bucket.map((appointment) => (
                      <ShiftRow key={appointment.id} appointment={appointment} onSelect={onSelect} />
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className={gridClass}>
            {visible.map((appointment) => (
              <ShiftRow key={appointment.id} appointment={appointment} onSelect={onSelect} />
            ))}
          </div>
        )}

        {!focused && items.length > PREVIEW_LIMIT ? (
          <button
            type="button"
            onClick={onToggleExpand}
            className={
              'mt-2 flex h-8 w-full items-center justify-center gap-1.5 rounded-md border border-dashed ' +
              'border-line bg-surface-page/50 text-xs font-semibold text-ink-secondary transition-colors ' +
              'hover:bg-surface-hover hover:text-ink-primary'
            }
          >
            {expanded ? (
              <>
                <CaretUp className="size-3.5" aria-hidden /> Collapse shifts
              </>
            ) : (
              <>
                <CaretDown className="size-3.5" aria-hidden /> Show {hiddenCount} more shifts
              </>
            )}
          </button>
        ) : null}
      </div>
    </section>
  );
}
