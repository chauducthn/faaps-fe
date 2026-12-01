import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router';
import { InlineAlert } from '@/shared/components/ui/InlineAlert';
import { toDateKey } from '../../../../shared/lib/appointmentDate';
import { useAllAdvisorAppointments } from '../../../appointment/hooks/queries/useAppointmentQueries';
import type { AdvisorAppointment } from '../../../appointment/types/appointment';
import { AppointmentActionModal } from '../../../appointment/components/AppointmentActionModal';
import { getPeriod, type DayPeriod } from '../../../appointment/components/WeeklyCalendarDay';
import { AppointmentsMonthView } from './AppointmentViews';
import { AdvisorShiftsPanel, type DayShiftGroup } from './AdvisorShiftsPanel';

const APPOINTMENTS_GRID_CLASS =
  'grid gap-4 overflow-y-auto overscroll-contain xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] ' +
  'xl:grid-rows-[minmax(0,1fr)]';

function matchesSearch(item: AdvisorAppointment, keyword: string): boolean {
  if (!keyword) return true;
  return (
    (item.studentName ?? '').toLowerCase().includes(keyword) ||
    (item.studentCode ?? '').toLowerCase().includes(keyword) ||
    (item.reason ?? '').toLowerCase().includes(keyword)
  );
}

export function AppointmentsTab() {
  const query = useAllAdvisorAppointments();
  const [selected, setSelected] = useState<AdvisorAppointment | null>(null);
  const [params] = useSearchParams();
  const [month, setMonth] = useState(() => new Date());
  const [focusedDayKey, setFocusedDayKey] = useState<string | null>(() => toDateKey(new Date()));
  const [search, setSearch] = useState('');
  const [period, setPeriod] = useState<DayPeriod>('ALL');
  const [expandedDays, setExpandedDays] = useState<Record<string, boolean>>({});
  const [mode, setMode] = useState('');
  const [status, setStatus] = useState('');

  const items = query.data ?? [];
  useEffect(() => {
    const linkedId = params.get('appointment');
    if (linkedId) setSelected(items.find((item) => item.id === linkedId) ?? null);
  }, [items, params]);

  const year = month.getFullYear();
  const monthIdx = month.getMonth();
  const daysInMonth = new Date(year, monthIdx + 1, 0).getDate();
  const keyword = search.trim().toLowerCase();

  const monthAppointments = useMemo(
    () =>
      items.filter((item) => {
        if (mode && item.consultationMode !== mode) return false;
        if (status && item.status !== status) return false;
        if (!matchesSearch(item, keyword)) return false;
        const date = new Date(item.startTime);
        return date.getFullYear() === year && date.getMonth() === monthIdx;
      }),
    [items, mode, status, keyword, year, monthIdx],
  );

  const byDay = useMemo(() => {
    const map = new Map<string, AdvisorAppointment[]>();
    for (let d = 1; d <= daysInMonth; d++) {
      map.set(toDateKey(new Date(year, monthIdx, d)), []);
    }
    for (const appt of monthAppointments) {
      const bucket = map.get(toDateKey(new Date(appt.startTime)));
      if (bucket) {
        bucket.push(appt);
        bucket.sort((a, b) => a.startTime.localeCompare(b.startTime));
      }
    }
    return map;
  }, [monthAppointments, year, monthIdx, daysInMonth]);

  const activeFocusKey = focusedDayKey && byDay.has(focusedDayKey) ? focusedDayKey : null;

  const visibleDays = useMemo<DayShiftGroup[]>(() => {
    const result: DayShiftGroup[] = [];
    for (let d = 1; d <= daysInMonth; d++) {
      const day = new Date(year, monthIdx, d);
      const key = toDateKey(day);
      if (activeFocusKey && key !== activeFocusKey) continue;
      const all = byDay.get(key) ?? [];
      const filtered = period === 'ALL' ? all : all.filter((item) => getPeriod(item.startTime) === period);
      if (activeFocusKey !== null || filtered.length > 0) {
        result.push({ day, key, items: filtered });
      }
    }
    return result;
  }, [activeFocusKey, byDay, daysInMonth, year, monthIdx, period]);

  const toggleExpand = (key: string) => setExpandedDays((prev) => ({ ...prev, [key]: !prev[key] }));

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4">
      <div className="admin-fill">
        <div className={APPOINTMENTS_GRID_CLASS}>
          <section
            className={
              'flex min-h-[20rem] flex-col overflow-hidden rounded-lg border border-line ' +
              'bg-white shadow-2xs xl:min-h-0'
            }
          >
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-4">
              {query.isError ? (
                <InlineAlert tone="error" role="alert">
                  Could not load your appointments.{' '}
                  <button type="button" onClick={() => void query.refetch()} className="font-semibold underline">
                    Retry
                  </button>
                </InlineAlert>
              ) : (
                <AppointmentsMonthView
                  month={month}
                  byDay={byDay}
                  selectedDateKey={activeFocusKey}
                  totalCount={monthAppointments.length}
                  isLoading={query.isLoading}
                  onMonthChange={setMonth}
                  onSelectDate={setFocusedDayKey}
                />
              )}
            </div>
          </section>

          <AdvisorShiftsPanel
            visibleDays={visibleDays}
            activeFocusKey={activeFocusKey}
            search={search}
            period={period}
            mode={mode}
            status={status}
            expandedDays={expandedDays}
            isLoading={query.isLoading}
            onSearchChange={setSearch}
            onPeriodChange={setPeriod}
            onModeChange={setMode}
            onStatusChange={setStatus}
            onFocusDay={setFocusedDayKey}
            onToggleExpand={toggleExpand}
            onSelect={setSelected}
          />
        </div>
      </div>

      <AppointmentActionModal appointment={selected} onClose={() => setSelected(null)} />
    </div>
  );
}
