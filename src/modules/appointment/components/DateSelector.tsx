// Week-paged date picker with live availability hints and quick actions.

import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { useQueries } from '@tanstack/react-query';
import { addDays, toDateKey } from '../../../shared/lib/appointmentDate';
import { APPOINTMENT_QUERY_KEYS } from '../hooks/queries/useAppointmentQueries';
import { appointmentService } from '../services/appointmentService';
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
  /** Optional compact control rendered on the far right of the calendar header. */
  headerRight?: ReactNode;
}

export function DateSelector({
  value,
  onChange,
  timeWindow,
  days = 28,
  advisorId,
  headerRight,
}: DateSelectorProps) {
  const today = useMemo(() => startOfDay(new Date()), []);
  const todayKey = toDateKey(today);
  const maxDate = useMemo(() => addDays(today, days - 1), [today, days]);
  const maxKey = toDateKey(maxDate);

  const allDays = useMemo(() => Array.from({ length: days }, (_, i) => addDays(today, i)), [today, days]);
  const allKeys = useMemo(() => allDays.map(toDateKey), [allDays]);
  const selected = useMemo(() => new Date(`${value}T00:00:00`), [value]);
  const selectedIdx = useMemo(() => Math.max(0, allKeys.indexOf(value)), [allKeys, value]);

  const [visibleStart, setVisibleStart] = useState(0);

  useEffect(() => {
    const diff = Math.round((startOfDay(selected).getTime() - today.getTime()) / DAY_MS);
    if (diff >= 0 && diff < days) {
      setVisibleStart((prev) => (diff < prev || diff >= prev + 7 ? Math.max(0, diff - 1) : prev));
    }
  }, [selected, today, days]);

  const slotQueries = useQueries({
    queries: allDays.map((day, idx) => {
      const key = toDateKey(day);
      const outOfRange = key < todayKey || key > maxKey;
      const inWindow = (idx >= visibleStart - 2 && idx <= visibleStart + 9) || idx === selectedIdx;
      return {
        queryKey: APPOINTMENT_QUERY_KEYS.availableSlots(key, advisorId ?? undefined),
        queryFn: () => appointmentService.getAvailableSlots(key, advisorId ?? undefined),
        enabled: !outOfRange && inWindow,
        staleTime: 1000 * 30,
      };
    }),
  });

  const counts = useMemo(
    () =>
      Object.fromEntries(
        allKeys.map((key, i) => {
          const data = slotQueries[i]?.data;
          return [key, data ? filterSlotsByWindow(data, timeWindow).length : null];
        }),
      ) as Record<string, number | null>,
    [allKeys, slotQueries, timeWindow],
  );

  return (
    <div className="rounded-lg border border-line bg-white p-4 shadow-2xs">
      <DateSelectorSummary
        selected={selected}
        today={today}
        selectedCount={counts[value] ?? null}
        headerRight={headerRight}
      />

      <DateSelectorWeekStrip
        days={allDays}
        value={value}
        todayKey={todayKey}
        maxKey={maxKey}
        counts={counts}
        loadingFlags={slotQueries.map((q) => q.isLoading)}
        onVisibleRangeChange={setVisibleStart}
        onSelect={onChange}
      />
    </div>
  );
}
