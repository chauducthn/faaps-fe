// Advisor appointments page with weekly calendar and searchable list views.
//
// The page follows the admin list-page anatomy: a page header with the KPI tiles, then one
// card that holds the filter bar and the working area. Only the working area scrolls.

import { useMemo, useState } from 'react';
import type { PaginationState, SortingState } from '@tanstack/react-table';
import { DataTable } from '../../../shared/components/common/DataTable';
import { AppointmentActionModal } from '../../appointment/components/AppointmentActionModal';
import { AdvisorScheduleModal } from '../../appointment/components/AdvisorScheduleModal';
import { WeeklyCalendar } from '../../appointment/components/WeeklyCalendar';
import {
  useAdvisorAppointments,
  useAllAdvisorAppointments,
} from '../../appointment/hooks/queries/useAppointmentQueries';
import { toDateKey, weekDays } from '../../../shared/lib/appointmentDate';
import type { AdvisorAppointment } from '../../appointment/types/appointment';
import { buildAdvisorAppointmentColumns } from '../components/appointments/AdvisorAppointmentsParts';
import {
  AdvisorAppointmentsCalendar,
  AdvisorAppointmentsError,
} from '../components/appointments/AdvisorAppointmentsCalendar';
import {
  AdvisorAppointmentsHeader,
  type AppointmentsViewMode,
} from '../components/appointments/AdvisorAppointmentsHeader';
import {
  AdvisorAppointmentsToolbar,
  type AppointmentsListTab,
} from '../components/appointments/AdvisorAppointmentsToolbar';
import { useRequestScheduleDeepLink } from '../hooks/useRequestScheduleDeepLink';

const ACTIVE_STATUSES: AdvisorAppointment['status'][] = ['PENDING', 'ACCEPTED'];
const HISTORY_STATUSES: AdvisorAppointment['status'][] = ['COMPLETED', 'NO_SHOW', 'CANCELLED', 'REJECTED'];

export default function AdvisorAppointments() {
  const [view, setView] = useState<AppointmentsViewMode>('calendar');
  const [weekAnchor, setWeekAnchor] = useState(() => new Date());
  const [selected, setSelected] = useState<AdvisorAppointment | null>(null);
  const schedule = useRequestScheduleDeepLink();

  const [tab, setTab] = useState<AppointmentsListTab>('upcoming');
  const [search, setSearch] = useState('');
  const [pagination, setPagination] = useState<PaginationState>({ pageIndex: 0, pageSize: 10 });
  const [sorting, setSorting] = useState<SortingState>([{ id: 'startTime', desc: false }]);

  const { from, to } = useMemo(() => {
    const days = weekDays(weekAnchor).map(toDateKey);
    return { from: days[0], to: days[6] };
  }, [weekAnchor]);

  const appointmentsQuery = useAdvisorAppointments(from, to);
  const allQuery = useAllAdvisorAppointments();

  const appointments = appointmentsQuery.data ?? [];
  const allAppointments = useMemo(() => allQuery.data ?? [], [allQuery.data]);

  const stats = useMemo(() => {
    const upcoming = allAppointments.filter((a) => ACTIVE_STATUSES.includes(a.status)).length;
    const pending = allAppointments.filter((a) => a.status === 'PENDING').length;
    const completed = allAppointments.filter((a) => a.status === 'COMPLETED').length;
    return { total: allAppointments.length, upcoming, pending, completed };
  }, [allAppointments]);

  const filtered = useMemo(() => {
    const keyword = search.trim().toLowerCase();
    return allAppointments
      .filter((a) => (tab === 'upcoming' ? ACTIVE_STATUSES.includes(a.status) : HISTORY_STATUSES.includes(a.status)))
      .filter((a) => {
        if (!keyword) return true;
        return (
          (a.studentName ?? '').toLowerCase().includes(keyword) ||
          (a.studentCode ?? '').toLowerCase().includes(keyword) ||
          (a.reason ?? '').toLowerCase().includes(keyword)
        );
      })
      .sort((a, b) =>
        tab === 'upcoming' ? a.startTime.localeCompare(b.startTime) : b.startTime.localeCompare(a.startTime),
      );
  }, [allAppointments, tab, search]);

  const switchTab = (next: AppointmentsListTab) => {
    setTab(next);
    setPagination((p) => ({ ...p, pageIndex: 0 }));
  };

  const columns = useMemo(() => buildAdvisorAppointmentColumns(setSelected), []);
  const pendingCount = appointments.filter((a) => a.status === 'PENDING').length;

  return (
    <div className="flex w-full flex-col gap-4 pb-4">
      <AdvisorAppointmentsHeader
        view={view}
        onViewChange={setView}
        stats={stats}
        isLoading={allQuery.isLoading}
      />

      <section className="overflow-hidden rounded-lg border border-line bg-white shadow-2xs">
        {view === 'calendar' ? (
          <AdvisorAppointmentsCalendar
            weekAnchor={weekAnchor}
            onWeekAnchorChange={setWeekAnchor}
            isFetching={appointmentsQuery.isFetching}
            onRefresh={() => appointmentsQuery.refetch()}
          >
            <div className="flex flex-col gap-4 p-4">
              {appointmentsQuery.isError ? (
                <AdvisorAppointmentsError onRetry={() => appointmentsQuery.refetch()} />
              ) : (
                <WeeklyCalendar
                  weekAnchor={weekAnchor}
                  appointments={appointments}
                  isLoading={appointmentsQuery.isLoading}
                  onSelect={setSelected}
                />
              )}

              {pendingCount > 0 && (
                <p className="rounded-md border border-dashed border-brand/30 bg-brand-soft/50 px-3 py-2 text-xs text-brand-ink">
                  {pendingCount} pending request{pendingCount === 1 ? '' : 's'} this week — open a slot to accept or
                  reject it.
                </p>
              )}
            </div>
          </AdvisorAppointmentsCalendar>
        ) : (
          <>
            <AdvisorAppointmentsToolbar
              search={search}
              onSearchChange={(value) => {
                setSearch(value);
                setPagination((p) => ({ ...p, pageIndex: 0 }));
              }}
              tab={tab}
              onTabChange={switchTab}
              upcomingCount={stats.upcoming}
              historyCount={stats.total - stats.upcoming}
            />

            {allQuery.isError ? (
              <div className="p-4">
                <AdvisorAppointmentsError onRetry={() => allQuery.refetch()} />
              </div>
            ) : (
              <DataTable
                columns={columns}
                data={filtered}
                searchKey="studentName"
                searchValue={search}
                searchPlaceholder="Search by student, ID, or reason..."
                showSearch={false}
                emptyText={tab === 'upcoming' ? 'No upcoming appointments.' : 'No history records yet.'}
                getRowId={(row) => row.id}
                isLoading={allQuery.isLoading}
                totalRowCount={filtered.length}
                pagination={pagination}
                onPaginationChange={setPagination}
                sorting={sorting}
                onSortingChange={setSorting}
                onSearchChange={(value) => {
                  setSearch(value);
                  setPagination((p) => ({ ...p, pageIndex: 0 }));
                }}
              />
            )}
          </>
        )}
      </section>

      <AppointmentActionModal appointment={selected} onClose={() => setSelected(null)} />
      <AdvisorScheduleModal
        open={schedule.context !== null}
        studentId={schedule.context?.studentId ?? null}
        studentName={schedule.context?.studentName ?? null}
        advisingRequestId={schedule.context?.advisingRequestId ?? null}
        onClose={schedule.close}
      />
    </div>
  );
}
