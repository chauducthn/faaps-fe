// src/components/appointments/WeeklyCalendar.tsx
import { useMemo } from 'react';
import { addDays, formatIsoTime, isToday, toDateKey, weekDays } from '../../../shared/lib/appointmentDate';
import { BookingStatusBadge } from './AppointmentBits';
import type { AdvisorAppointment } from '../types/appointment';
import { cn } from '@/shared/lib/utils';

interface WeeklyCalendarProps {
  /** Any date inside the displayed week. */
  weekAnchor: Date;
  appointments: AdvisorAppointment[];
  isLoading: boolean;
  onSelect: (appointment: AdvisorAppointment) => void;
  /** Extra classes for the scroll container that wraps the grid. */
  className?: string;
}

/** Left accent of each status chip: warning / success / danger / neutral only. */
const STATUS_BORDER: Record<AdvisorAppointment['status'], string> = {
  PENDING: 'border-l-amber-400',
  ACCEPTED: 'border-l-emerald-500',
  EXPIRED: 'border-l-ink-subtle/50',
  AWAITING_REPORT: 'border-l-amber-400',
  REJECTED: 'border-l-red-500',
  CANCELLED: 'border-l-ink-subtle/50',
  COMPLETED: 'border-l-ink-subtle/50',
  NO_SHOW: 'border-l-red-500',
};

const STATUS_BG: Record<AdvisorAppointment['status'], string> = {
  PENDING: 'bg-amber-50',
  ACCEPTED: 'bg-emerald-50',
  EXPIRED: 'bg-surface-page',
  AWAITING_REPORT: 'bg-amber-50',
  REJECTED: 'bg-red-50',
  CANCELLED: 'bg-surface-page',
  COMPLETED: 'bg-surface-page',
  NO_SHOW: 'bg-red-50',
};

/**
 * A lightweight 7-day grid (Mon -> Sun) built with plain Tailwind grid/flexbox.
 * Appointments are grouped per day and stacked vertically inside their column.
 */
export function WeeklyCalendar({ weekAnchor, appointments, isLoading, onSelect, className }: WeeklyCalendarProps) {
  const days = useMemo(() => weekDays(weekAnchor), [weekAnchor]);

  const byDay = useMemo(() => {
    const map = new Map<string, AdvisorAppointment[]>();
    for (const day of days) map.set(toDateKey(day), []);
    for (const appointment of appointments) {
      const key = toDateKey(new Date(appointment.startTime));
      const bucket = map.get(key);
      if (bucket) {
        bucket.push(appointment);
        bucket.sort((a, b) => a.startTime.localeCompare(b.startTime));
      }
    }
    return map;
  }, [appointments, days]);

  return (
    <div className={cn('overflow-x-auto rounded-lg border border-line bg-white', className)}>
      <div className="min-w-[820px]">
        {/* Day headers */}
        <div className="grid grid-cols-7 border-b border-line">
          {days.map((day) => (
            <div
              key={toDateKey(day)}
              className={cn(
                'border-r border-line px-2 py-2.5 text-center last:border-r-0',
                isToday(day) && 'bg-brand-soft/50',
              )}
            >
              <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-subtle">
                {day.toLocaleDateString('en-US', { weekday: 'short' })}
              </p>
              <p className={cn('mt-0.5 text-[13px] font-semibold', isToday(day) ? 'text-brand' : 'text-ink-primary')}>
                {day.getDate()}
              </p>
            </div>
          ))}
        </div>

        {/* Day bodies */}
        <div className="grid grid-cols-7">
          {days.map((day) => {
            const key = toDateKey(day);
            const items = byDay.get(key) ?? [];
            return (
              <div
                key={key}
                className={cn(
                  'min-h-[320px] border-r border-line p-2 last:border-r-0',
                  isToday(day) && 'bg-brand-soft/30',
                )}
              >
                {isLoading ? (
                  <div className="space-y-2">
                    <div className="h-12 animate-pulse rounded-md bg-surface-page" />
                    <div className="h-12 animate-pulse rounded-md bg-surface-page" />
                  </div>
                ) : items.length === 0 ? (
                  <p className="pt-6 text-center text-[11px] font-medium text-ink-subtle">Free</p>
                ) : (
                  <div className="flex flex-col gap-2">
                    {items.map((appointment) => (
                      <button
                        key={appointment.id}
                        type="button"
                        onClick={() => onSelect(appointment)}
                        className={cn(
                          'rounded-md border border-line border-l-[3px] p-2 text-left transition-colors hover:border-ink-subtle/50',
                          STATUS_BG[appointment.status],
                          STATUS_BORDER[appointment.status],
                        )}
                      >
                        <p className="text-[12px] font-semibold text-ink-primary">
                          {formatIsoTime(appointment.startTime)}
                        </p>
                        <p className="mt-0.5 truncate text-[12px] font-medium text-ink-primary">
                          {appointment.studentName ?? '—'}
                        </p>
                        <p className="mt-1 line-clamp-2 text-[11px] text-ink-muted">{appointment.reason}</p>
                        <div className="mt-1.5">
                          <BookingStatusBadge status={appointment.status} />
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

/** "Oct 20 – Oct 26, 2026" label of the displayed week. */
export const weekLabel = (weekAnchor: Date): string => {
  const days = weekDays(weekAnchor);
  const first = days[0];
  const last = days[6];
  const fmt: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric' };
  if (first.getMonth() === last.getMonth()) {
    return `${first.toLocaleDateString('en-US', fmt)} – ${last.getDate()}, ${last.getFullYear()}`;
  }
  return `${first.toLocaleDateString('en-US', fmt)} – ${last.toLocaleDateString('en-US', { ...fmt, year: 'numeric' })}`;
};

/** Previous / next week anchors. */
export const shiftWeek = (weekAnchor: Date, weeks: number): Date => addDays(weekAnchor, weeks * 7);
