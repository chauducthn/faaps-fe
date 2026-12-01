// src/components/appointments/WeeklyCalendar.tsx
import { useMemo, useState } from 'react';
import { addDays, toDateKey, weekDays } from '../../../shared/lib/appointmentDate';
import type { AdvisorAppointment } from '../types/appointment';
import { cn } from '@/shared/lib/utils';
import { getPeriod, WeeklyCalendarDaySection, type DayPeriod } from './WeeklyCalendarDay';
import { WeeklyCalendarStrip } from './WeeklyCalendarStrip';

interface WeeklyCalendarProps {
  /** Any date inside the displayed week. */
  weekAnchor: Date;
  appointments: AdvisorAppointment[];
  isLoading: boolean;
  onSelect: (appointment: AdvisorAppointment) => void;
  onPrevWeek?: () => void;
  onNextWeek?: () => void;
  /** Extra classes for the outer container. */
  className?: string;
}

const PERIOD_OPTIONS: { key: DayPeriod; label: string }[] = [
  { key: 'ALL', label: 'All day' },
  { key: 'MORNING', label: 'Morning' },
  { key: 'AFTERNOON', label: 'Afternoon' },
  { key: 'EVENING', label: 'Evening' },
];

/** High-density 7-day calendar matching DateSelectorWeekStrip, built for up to 50+ shifts/day. */
export function WeeklyCalendar({
  weekAnchor,
  appointments,
  isLoading,
  onSelect,
  onPrevWeek,
  onNextWeek,
  className,
}: WeeklyCalendarProps) {
  const days = useMemo(() => weekDays(weekAnchor), [weekAnchor]);
  const [focusedDayKey, setFocusedDayKey] = useState<string | null>(null);
  const [period, setPeriod] = useState<DayPeriod>('ALL');
  const [expandedDays, setExpandedDays] = useState<Record<string, boolean>>({});

  const byDay = useMemo(() => {
    const map = new Map<string, AdvisorAppointment[]>(days.map((day) => [toDateKey(day), []]));
    for (const appointment of appointments) {
      const bucket = map.get(toDateKey(new Date(appointment.startTime)));
      if (bucket) {
        bucket.push(appointment);
        bucket.sort((a, b) => a.startTime.localeCompare(b.startTime));
      }
    }
    return map;
  }, [appointments, days]);

  const activeFocusKey = focusedDayKey && byDay.has(focusedDayKey) ? focusedDayKey : null;

  const visibleDays = useMemo(() => {
    const list = activeFocusKey ? days.filter((d) => toDateKey(d) === activeFocusKey) : days;
    return list
      .map((day) => {
        const key = toDateKey(day);
        const all = byDay.get(key) ?? [];
        const items = period === 'ALL' ? all : all.filter((item) => getPeriod(item.startTime) === period);
        return { day, key, items };
      })
      .filter((entry) => activeFocusKey !== null || entry.items.length > 0);
  }, [activeFocusKey, byDay, days, period]);

  const toggleExpand = (key: string) => setExpandedDays((prev) => ({ ...prev, [key]: !prev[key] }));

  return (
    <div className={cn('space-y-3', className)}>
      <WeeklyCalendarStrip
        days={days}
        byDay={byDay}
        activeFocusKey={activeFocusKey}
        totalCount={appointments.length}
        isLoading={isLoading}
        onSelectDay={setFocusedDayKey}
        onPrevWeek={onPrevWeek}
        onNextWeek={onNextWeek}
      />

      <div className="flex flex-wrap items-center gap-1">
        {PERIOD_OPTIONS.map((opt) => (
          <button
            key={opt.key}
            type="button"
            aria-pressed={period === opt.key}
            onClick={() => setPeriod(opt.key)}
            className={cn(
              'h-7 rounded-sm px-2.5 text-[11px] font-semibold transition-colors',
              period === opt.key
                ? 'bg-brand-soft text-brand-ink ring-1 ring-inset ring-brand/25'
                : 'bg-surface-page text-ink-muted ring-1 ring-inset ring-line hover:bg-surface-hover hover:text-ink-primary',
            )}
          >
            {opt.label}
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="space-y-2">
          {[0, 1, 2].map((i) => <div key={i} className="h-14 animate-pulse rounded-lg bg-surface-page" />)}
        </div>
      ) : visibleDays.length === 0 ? (
        <div className="rounded-lg border border-dashed border-line bg-surface-page/40 px-4 py-10 text-center">
          <p className="text-sm font-medium text-ink-secondary">
            {activeFocusKey ? 'No shifts scheduled on this day.' : 'No shifts scheduled for this period.'}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {visibleDays.map(({ day, key, items }) => (
            <WeeklyCalendarDaySection
              key={key}
              day={day}
              items={items}
              focused={activeFocusKey === key}
              expanded={Boolean(expandedDays[key])}
              onToggleExpand={() => toggleExpand(key)}
              onFocusDay={() => setFocusedDayKey(key)}
              onSelect={onSelect}
            />
          ))}
        </div>
      )}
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
