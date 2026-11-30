// Advisor Portal overview dashboard.
//
// The page is the advisor's landing view: a greeting, the metrics that need attention, the
// shared request queue, the booking calendar and the students in their care. The request
// table keeps its own tabs so the advisor can work the queue without leaving the overview,
// and the calendar lives here instead of on a separate Appointments page.

import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { ArrowRight } from '@phosphor-icons/react';
import { toast } from 'sonner';
import { useAuth } from '../../auth/stores/useAuth';
import { useAdviseeStudents, useAdvisorAdvisingRequests } from '../hooks/queries/useAdvisorQueries';
import { useRequiredCredits } from '../hooks/queries/useRequiredCredits';
import { RequestListTable } from '../components/RequestListTable';
import { StudentsAtRiskWidget } from '../components/StudentsAtRiskWidget';
import { AtRiskStudentsWidget } from '../components/AtRiskStudentsWidget';
import { Student360Modal } from '../components/Student360Modal';
import { advisorService, type AdvisorStudentDetail } from '../services/advisorService';
import { apiMessage } from '@/shared/lib/apiMessage';
import { AdvisorPortalHeader, AdvisorQuickLinks } from '../components/portal/AdvisorPortalHeader';
import { AssignedStudentsSection } from '../components/portal/AssignedStudentsSection';
import { AdvisorSearchField } from '../components/workspace/AdvisorFilters';
import { AdvisorCalendarWidget } from '../components/appointments/AdvisorCalendarWidget';
import { AppointmentActionModal } from '../../appointment/components/AppointmentActionModal';
import { AdvisorScheduleModal } from '../../appointment/components/AdvisorScheduleModal';
import { useRequestScheduleDeepLink } from '../hooks/useRequestScheduleDeepLink';
import type { AdvisorAppointment } from '../../appointment/types/appointment';

const COUNT_SIZE = 50;

export default function AdvisorPortal() {
  const user = useAuth((s) => s.user);
  const [search, setSearch] = useState('');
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

  const atRisk = useMemo(
    () => students.filter((s) => s.academicStatus === 'PROBATION' || s.academicStatus === 'SUSPENDED'),
    [students],
  );

  const topStudents = useMemo(() => students.slice(0, 5), [students]);
  const pendingCount = pendingQuery.data?.length ?? 0;

  const openRiskDetail = async (studentId: string) => {
    try {
      const result = await advisorService.getStudentDetail(studentId);
      setRiskDetail(result);
    } catch (error) {
      toast.error(apiMessage(error));
    }
  };

  return (
    <div className="w-full space-y-6 pb-4">
      <AdvisorPortalHeader
        advisorName={user?.fullName ?? 'Advisor'}
        totalStudents={totalStudents}
        atRiskCount={atRisk.length}
        pendingCount={pendingCount}
        studentsLoading={studentsQuery.isLoading}
        pendingLoading={pendingQuery.isLoading}
        inProgressLoading={inProgressQuery.isLoading}
        resolvedLoading={resolvedQuery.isLoading}
        pendingTotal={pendingQuery.data?.length}
        inProgressTotal={inProgressQuery.data?.length}
        resolvedTotal={resolvedQuery.data?.length}
      />

      <StudentsAtRiskWidget />

      <AtRiskStudentsWidget onViewDetail={openRiskDetail} />

      <AdvisorQuickLinks />

      <AdvisorCalendarWidget onSelect={setSelectedAppointment} />

      <section className="rounded-lg border border-line bg-white p-6 shadow-2xs sm:p-8">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h2 className="text-lg font-semibold tracking-tight text-ink-primary">Advising Requests</h2>
            <p className="mt-1.5 text-sm font-medium leading-relaxed text-ink-muted">
              Every advisor sees the requests in the shared queue — claim the ones you want to help with.
            </p>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <AdvisorSearchField
              value={search}
              onChange={setSearch}
              placeholder="Search by student or title..."
              ariaLabel="Search requests"
              className="sm:w-72"
            />
            <Link
              to="/advisor/advising-requests"
              className="inline-flex h-9 items-center justify-center gap-1.5 rounded-md px-4 text-sm font-semibold text-brand transition-colors hover:bg-brand-soft"
            >
              View all <ArrowRight className="size-4" aria-hidden />
            </Link>
          </div>
        </div>

        <div className="mt-6">
          <RequestListTable search={search.trim()} />
        </div>
      </section>

      <AssignedStudentsSection
        totalStudents={totalStudents}
        atRiskCount={atRisk.length}
        topStudents={topStudents}
        isLoading={studentsQuery.isLoading}
        isError={studentsQuery.isError}
        onRetry={() => studentsQuery.refetch()}
        onOpenStudent={openRiskDetail}
        requiredCreditsFor={requiredCreditsFor}
        defaultRequiredCredits={defaultRequiredCredits}
      />

      <Student360Modal detail={riskDetail} onClose={() => setRiskDetail(null)} />

      <AppointmentActionModal
        appointment={selectedAppointment}
        onClose={() => setSelectedAppointment(null)}
      />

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
