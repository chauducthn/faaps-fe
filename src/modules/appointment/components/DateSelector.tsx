// Week-paged date picker with live availability hints and quick actions.

import { useEffect, useMemo, useState } from 'react';
import { useQueries } from '@tanstack/react-query';
import { addDays, toDateKey } from '../../../shared/lib/appointmentDate';
import { APPOINTMENT_QUERY_KEYS } from '../hooks/queries/useAppointmentQueries';
import { appointmentService } from '../services/appointmentService';
import { DateSelectorHeader } from './date-selector/DateSelectorHeader';
import { DateSelectorSummary } from './date-selector/DateSelectorSummary';
import { DateSelectorWeekStrip } from './date-selector/DateSelectorWeekStrip';
import { DAY_MS, startOfDay } from './date-selector/dateSelectorUtils';
import { filterSlotsByWindow, type TimeWindow } from '../utils/slotFilter';

interface DateSelectorProps {
  /** "yyyy-MM-dd" */
  value: string;
  onChange: (value: string) => void;
  /** Optional time-of-day filter so day slot counts match the active time range. */
  timeWindow?: TimeWindow;
  /** How many days ahead can be booked (total horizon). */
  days?: number;
  /** The chosen advisor, so free-slot counts match them. Empty falls back to the student's assigned advisor. */
  advisorId?: string | null;
}

export function DateSelector({
  value,
  onChange,
  timeWindow,
  days = 28,
  advisorId,
}: DateSelectorProps) {
  const today = useMemo(() => startOfDay(new Date()), []);
  const todayKey = toDateKey(today);
  const maxDate = useMemo(() => addDays(today, days - 1), [today, days]);
  const maxKey = toDateKey(maxDate);

  const [weekOffset, setWeekOffset] = useState(0);

  const selected = useMemo(() => new Date(`${value}T00:00:00`), [value]);
  const weekStart = useMemo(() => addDays(today, weekOffset * 7), [today, weekOffset]);
  const visibleDays = useMemo(() => Array.from({ length: 7 }, (_, i) => addDays(weekStart, i)), [weekStart]);
  const visibleKeys = useMemo(() => visibleDays.map(toDateKey), [visibleDays]);

  useEffect(() => {
    const diff = Math.round((startOfDay(selected).getTime() - today.getTime()) / DAY_MS);
    if (diff < 0) {
      setWeekOffset(0);
      return;
    }
    const needed = Math.floor(diff / 7);
    if (value < visibleKeys[0] || value > visibleKeys[visibleKeys.length - 1]) {
      setWeekOffset(needed);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  const slotQueries = useQueries({
    queries: visibleDays.map((day) => {
      const key = toDateKey(day);
      const outOfRange = key < todayKey || key > maxKey;
      return {
        queryKey: APPOINTMENT_QUERY_KEYS.availableSlots(key, advisorId ?? undefined),
        queryFn: () => appointmentService.getAvailableSlots(key, advisorId ?? undefined),
        enabled: !outOfRange,
        staleTime: 1000 * 30,
      };
    }),
  });

  const counts = useMemo(
    () =>
      Object.fromEntries(
        visibleKeys.map((key, i) => {
          const data = slotQueries[i]?.data;
          return [key, data ? filterSlotsByWindow(data, timeWindow).length : null];
        }),
      ) as Record<string, number | null>,
    [visibleKeys, slotQueries, timeWindow],
  );

  const canPrevWeek = weekOffset > 0;
  const canNextWeek = toDateKey(weekStart) <= maxKey && toDateKey(addDays(weekStart, 7)) <= maxKey;

  return (
    <div className="rounded-lg border border-line bg-white p-4 shadow-2xs">
      <DateSelectorHeader />

      <DateSelectorSummary
        selected={selected}
        today={today}
        selectedCount={counts[value] ?? null}
      />

      <DateSelectorWeekStrip
        visibleDays={visibleDays}
        value={value}
        todayKey={todayKey}
        maxKey={maxKey}
        counts={counts}
        loadingFlags={slotQueries.map((q) => q.isLoading)}
        canPrevWeek={canPrevWeek}
        canNextWeek={canNextWeek}
        onPrevWeek={() => setWeekOffset((w) => Math.max(0, w - 1))}
        onNextWeek={() => setWeekOffset((w) => w + 1)}
        onSelect={onChange}
      />
    </div>
  );
}
