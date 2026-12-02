import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router';
import { InlineAlert } from '@/shared/components/ui/InlineAlert';
import { toDateKey } from '../../../../shared/lib/appointmentDate';
import { useAllAdvisorAppointments } from '../../../appointment/hooks/queries/useAppointmentQueries';
import { useBulkDeleteAdvisorAppointmentsMutation } from '../../../appointment/hooks/mutations/useAppointmentMutations';
import type { AdvisorAppointment } from '../../../appointment/types/appointment';
import { AppointmentActionModal } from '../../../appointment/components/AppointmentActionModal';
import { getPeriod, type DayPeriod } from '../../../appointment/components/WeeklyCalendarDay';
import {
  groupMonthAppointmentsByDay,
  matchesAppointmentSearch,
  sortDayGroups,
  type AppointmentSortMode,
} from '../../utils/requestSorting';
import { AdvisorAdvisingInfoPanel } from './AdvisorAdvisingInfoPanel';
import { AdvisorLeftTabBar, AdvisorMonthOverview } from './AdvisorMonthOverview';
import { AppointmentsMonthView } from './AppointmentViews';
import { AdvisorShiftsPanel, type DayShiftGroup } from './AdvisorShiftsPanel';

const APPOINTMENTS_GRID_CLASS =
  'grid gap-4 overflow-y-auto overscroll-contain xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] ' +
  'xl:grid-rows-[minmax(0,1fr)]';

export function AppointmentsTab() {
  const query = useAllAdvisorAppointments();
  const bulkDelete = useBulkDeleteAdvisorAppointmentsMutation();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [leftTab, setLeftTab] = useState<'calendar' | 'info'>('calendar');
  const [modalAppointment, setModalAppointment] = useState<AdvisorAppointment | null>(null);
  const [params] = useSearchParams();
  const [month, setMonth] = useState(() => new Date());
  const [focusedDayKey, setFocusedDayKey] = useState<string | null>(() => toDateKey(new Date()));
  const [search, setSearch] = useState('');
  const [period, setPeriod] = useState<DayPeriod>('ALL');
  const [expandedDays, setExpandedDays] = useState<Record<string, boolean>>({});
  const [mode, setMode] = useState('');
  const [status, setStatus] = useState('');
  const [sortMode, setSortMode] = useState<AppointmentSortMode>('smart');

  const items = query.data ?? [];
  const selected = useMemo(
    () => (selectedId ? items.find((item) => item.id === selectedId) ?? null : null),
    [items, selectedId],
  );
  const effectiveLeftTab = leftTab === 'info' && selected ? 'info' : 'calendar';

  useEffect(() => {
    const linkedId = params.get('appointment');
    if (linkedId) {
      setSelectedId(linkedId);
      setLeftTab('info');
    }
  }, [params]);

  const year = month.getFullYear();
  const monthIdx = month.getMonth();
  const daysInMonth = new Date(year, monthIdx + 1, 0).getDate();
  const keyword = search.trim().toLowerCase();

  const monthAll = useMemo(
    () =>
      items.filter((item) => {
        const date = new Date(item.startTime);
        return date.getFullYear() === year && date.getMonth() === monthIdx;
      }),
    [items, year, monthIdx],
  );

  const monthAppointments = useMemo(
    () =>
      monthAll.filter((item) => {
        if (mode && item.consultationMode !== mode) return false;
        if (status && item.status !== status) return false;
        return matchesAppointmentSearch(item, keyword);
      }),
    [monthAll, mode, status, keyword],
  );

  const byDay = useMemo(
    () => groupMonthAppointmentsByDay(monthAppointments, year, monthIdx, daysInMonth, sortMode),
    [monthAppointments, year, monthIdx, daysInMonth, sortMode],
  );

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
    return activeFocusKey ? result : sortDayGroups(result, sortMode);
  }, [activeFocusKey, byDay, daysInMonth, year, monthIdx, period, sortMode]);

  const toggleExpand = (key: string) => setExpandedDays((prev) => ({ ...prev, [key]: !prev[key] }));
  const handleJumpToday = () => {
    const now = new Date();
    setMonth(new Date(now.getFullYear(), now.getMonth(), 1));
    setFocusedDayKey(toDateKey(now));
  };
  const handleSelectAppointment = (appt: AdvisorAppointment) => {
    const endMs = new Date(appt.endTime).getTime();
    const isActiveOrUpcoming =
      (appt.status === 'ACCEPTED' || appt.status === 'AWAITING_REPORT') &&
      (Number.isNaN(endMs) || endMs + 15 * 60_000 >= Date.now());
    if (isActiveOrUpcoming) {
      setSelectedId(appt.id);
      setLeftTab('info');
      return;
    }
    setModalAppointment(appt);
  };

  const leftToggle = <AdvisorLeftTabBar activeTab={effectiveLeftTab} selected={selected} onChange={setLeftTab} />;

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4">
      <div className="admin-fill">
        <div className={APPOINTMENTS_GRID_CLASS}>
          {effectiveLeftTab === 'info' && selected ? (
            <AdvisorAdvisingInfoPanel
              appointment={selected}
              headerToggle={leftToggle}
              onOpenModal={() => setModalAppointment(selected)}
            />
          ) : (
            <section className="flex min-h-[20rem] flex-col overflow-hidden rounded-lg border border-line bg-white shadow-2xs xl:min-h-0">
              <div className="flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain p-4">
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
                    onSelectAppointment={handleSelectAppointment}
                    headerEnd={leftToggle}
                  />
                )}
              </div>
            </section>
          )}

          <div className="flex min-h-[20rem] flex-col gap-3 xl:min-h-0">
            <AdvisorMonthOverview
              appointments={monthAll}
              activeStatus={status}
              isLoading={query.isLoading}
              onStatusFilter={(next) => {
                setStatus(next);
                if (next) setFocusedDayKey(null);
              }}
            />

            <AdvisorShiftsPanel
              visibleDays={visibleDays}
              activeFocusKey={activeFocusKey}
              search={search}
              period={period}
              mode={mode}
              status={status}
              sortMode={sortMode}
              expandedDays={expandedDays}
              isLoading={query.isLoading}
              isDeleting={bulkDelete.isPending}
              onSearchChange={setSearch}
              onPeriodChange={setPeriod}
              onModeChange={setMode}
              onStatusChange={setStatus}
              onSortModeChange={setSortMode}
              onFocusDay={setFocusedDayKey}
              onJumpToday={handleJumpToday}
              onToggleExpand={toggleExpand}
              onSelect={handleSelectAppointment}
              onBulkDelete={(ids, onDone) => bulkDelete.mutate(ids, { onSuccess: onDone })}
            />
          </div>
        </div>
      </div>

      <AppointmentActionModal appointment={modalAppointment} onClose={() => setModalAppointment(null)} />
    </div>
  );
}
