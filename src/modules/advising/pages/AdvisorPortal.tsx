// Advisor Portal overview dashboard — contained 100vh layout following UI_RULES.md §7.

import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { ArrowRight, CalendarBlank, Tray as Inbox } from '@phosphor-icons/react';
import { toast } from 'sonner';
import { useAuth } from '../../auth/stores/useAuth';
import { useAdviseeStudents, useAdvisorAdvisingRequests } from '../hooks/queries/useAdvisorQueries';
import { useRequiredCredits } from '../hooks/queries/useRequiredCredits';
import { useAtRiskStudents } from '../hooks/queries/useAtRiskStudents';
import { RequestListTable } from '../components/RequestListTable';
import { Student360Modal } from '../components/Student360Modal';
import { advisorService, type AdvisorStudentDetail } from '../services/advisorService';
import { apiMessage } from '@/shared/lib/apiMessage';
import { AdvisorPortalHeader } from '../components/portal/AdvisorPortalHeader';
import { AdvisorAssignedStudentsCard } from '../components/portal/AdvisorAssignedStudentsCard';
import { AdvisorAtRiskListCard, AdvisorRiskSummaryCard } from '../components/portal/AdvisorOverviewSideRail';
import { AdvisorSearchField } from '../components/workspace/AdvisorFilters';
import { AdvisorCalendarWidget } from '../components/appointments/AdvisorCalendarWidget';
import { AppointmentActionModal } from '../../appointment/components/AppointmentActionModal';
import { AdvisorScheduleModal } from '../../appointment/components/AdvisorScheduleModal';
import { useRequestScheduleDeepLink } from '../hooks/useRequestScheduleDeepLink';
import { ADMIN_TAB_LIST_CLASS, adminTabClass } from '../../management/components/AdminTabBar';
import type { AdvisorAppointment } from '../../appointment/types/appointment';

const COUNT_SIZE = 50;

const DASHBOARD_GRID_CLASS =
  'grid gap-4 overflow-y-auto overscroll-contain xl:grid-cols-[minmax(0,1fr)_340px] xl:grid-rows-[minmax(0,1fr)] ' +
  '2xl:grid-cols-[minmax(0,1fr)_360px]';

export default function AdvisorPortal() {
  const user = useAuth((s) => s.user);
  const [search, setSearch] = useState('');
  const [workTab, setWorkTab] = useState<'requests' | 'calendar'>('requests');
  const [riskDetail, setRiskDetail] = useState<AdvisorStudentDetail | null>(null);
  const [selectedAppointment, setSelectedAppointment] = useState<AdvisorAppointment | null>(null);
  const schedule = useRequestScheduleDeepLink();

  const studentsQuery = useAdviseeStudents({ page: 0, size: COUNT_SIZE });
  const pendingQuery = useAdvisorAdvisingRequests({ status: 'PENDING' });
  const inProgressQuery = useAdvisorAdvisingRequests({ status: 'IN_PROGRESS' });
  const resolvedQuery = useAdvisorAdvisingRequests({ status: 'RESOLVED' });
  const { requiredCreditsFor, defaultRequiredCredits } = useRequiredCredits();

  const students = useMemo(() => studentsQuery.data?.items ?? [], [studentsQuery.data?.items]);
  const totalStudents = studentsQuery.data?.totalElements ?? students.length;
  // Same risk engine (and cached query) as the At-risk students list, so the KPI and the list agree.
  const atRiskQuery = useAtRiskStudents();
  const atRiskCount = atRiskQuery.data?.total ?? atRiskQuery.data?.data?.length ?? 0;
  const pendingCount = pendingQuery.data?.length ?? 0;

  const openRiskDetail = async (studentId: string) => {
    try {
      setRiskDetail(await advisorService.getStudentDetail(studentId));
    } catch (error) {
      toast.error(apiMessage(error));
    }
  };

  return (
    <div className="flex w-full flex-col gap-4">
      <AdvisorPortalHeader
        advisorName={user?.fullName ?? 'Advisor'}
        totalStudents={totalStudents}
        atRiskCount={atRiskCount}
        pendingCount={pendingCount}
        studentsLoading={studentsQuery.isLoading}
        pendingLoading={pendingQuery.isLoading}
        inProgressLoading={inProgressQuery.isLoading}
        resolvedLoading={resolvedQuery.isLoading}
        pendingTotal={pendingQuery.data?.length}
        inProgressTotal={inProgressQuery.data?.length}
        resolvedTotal={resolvedQuery.data?.length}
      />

      <div className="admin-fill">
        <div className={DASHBOARD_GRID_CLASS}>
          <div className="flex min-w-0 flex-col gap-4 xl:min-h-0">
            <section className="flex min-h-0 flex-col overflow-hidden rounded-lg border border-line bg-white shadow-2xs xl:min-h-[16rem] xl:flex-[3]">
              <header className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-line-soft px-4 py-2.5">
                <div role="tablist" aria-label="Overview workspace" className={ADMIN_TAB_LIST_CLASS}>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={workTab === 'requests'}
                    onClick={() => setWorkTab('requests')}
                    className={adminTabClass(workTab === 'requests')}
                  >
                    <Inbox className="size-4" aria-hidden /> Advising Requests
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={workTab === 'calendar'}
                    onClick={() => setWorkTab('calendar')}
                    className={adminTabClass(workTab === 'calendar')}
                  >
                    <CalendarBlank className="size-4" aria-hidden /> Calendar
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  {workTab === 'requests' && (
                    <AdvisorSearchField
                      value={search}
                      onChange={setSearch}
                      placeholder="Search requests..."
                      ariaLabel="Search requests"
                      className="w-52"
                    />
                  )}
                  <Link
                    to={workTab === 'calendar' ? '/advisor/advising-requests?tab=appointments' : '/advisor/advising-requests'}
                    className="inline-flex h-8 shrink-0 items-center gap-1 rounded-md px-2.5 text-xs font-semibold text-brand transition-colors hover:bg-brand-soft"
                  >
                    View all <ArrowRight className="size-3.5" aria-hidden />
                  </Link>
                </div>
              </header>

              <div className="min-h-0 flex-1 overflow-y-auto p-4">
                {workTab === 'requests' ? (
                  <RequestListTable search={search.trim()} />
                ) : (
                  <AdvisorCalendarWidget onSelect={setSelectedAppointment} />
                )}
              </div>
            </section>

            <AdvisorAssignedStudentsCard
              students={students}
              totalStudents={totalStudents}
              atRiskCount={atRiskCount}
              isLoading={studentsQuery.isLoading}
              isError={studentsQuery.isError}
              onRetry={() => void studentsQuery.refetch()}
              onOpenStudent={openRiskDetail}
              requiredCreditsFor={requiredCreditsFor}
              defaultRequiredCredits={defaultRequiredCredits}
              className="max-h-[22rem] xl:max-h-none xl:min-h-[10rem] xl:flex-[2]"
            />
          </div>

          <div className="flex min-w-0 flex-col gap-4 xl:min-h-0">
            <AdvisorRiskSummaryCard className="shrink-0" />
            <AdvisorAtRiskListCard onViewDetail={openRiskDetail} className="xl:min-h-[10rem] xl:flex-1" />
          </div>
        </div>
      </div>

      <Student360Modal detail={riskDetail} onClose={() => setRiskDetail(null)} />
      <AppointmentActionModal appointment={selectedAppointment} onClose={() => setSelectedAppointment(null)} />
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
