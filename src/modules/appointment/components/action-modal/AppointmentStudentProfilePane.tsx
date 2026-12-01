// Integrated Student 360 Profile pane rendered inside AppointmentActionModal.
// Sub-tabs (Overview / Transcript / History) live in the modal's single top tab bar.

import { useMemo, type ReactNode } from 'react';
import { useQuery } from '@tanstack/react-query';
import { InlineAlert } from '@/shared/components/ui/InlineAlert';
import { advisorService } from '../../../advising/services/advisorService';
import { appointmentService } from '../../services/appointmentService';
import StudentTranscriptTab from '../../../advising/components/student360/StudentTranscriptTab';
import { CompactStudentOverview } from './CompactStudentOverview';
import { StudentUnifiedHistory } from './StudentUnifiedHistory';

export type StudentProfileSubTab = 'overview' | 'transcript' | 'history';

export function AppointmentStudentProfilePane({
  studentId,
  subTab,
  appointmentContent,
}: {
  studentId: string | null | undefined;
  subTab: StudentProfileSubTab;
  appointmentContent?: ReactNode;
}) {
  const sid = studentId ?? '';

  const detailQuery = useQuery({
    queryKey: ['advisor', 'student-detail', sid],
    queryFn: () => advisorService.getStudentDetail(sid),
    enabled: Boolean(sid),
    staleTime: 1000 * 30,
  });
  const requestsQuery = useQuery({
    queryKey: ['advisor', 'advising-requests', { studentId: sid }],
    queryFn: () => advisorService.getAdvisingRequests(),
    enabled: Boolean(sid),
    staleTime: 1000 * 30,
  });
  const appointmentsQuery = useQuery({
    queryKey: ['advisor', 'appointments', 'all', sid],
    queryFn: () => appointmentService.getAllAdvisorAppointments(),
    enabled: Boolean(sid),
    staleTime: 1000 * 30,
  });

  const history = useMemo(
    () => (sid ? (requestsQuery.data ?? []).filter((r) => r.studentId === sid) : []),
    [requestsQuery.data, sid],
  );
  const appointments = useMemo(
    () =>
      sid
        ? (appointmentsQuery.data ?? [])
            .filter((a) => a.studentId === sid)
            .sort((a, b) => b.startTime.localeCompare(a.startTime))
        : [],
    [appointmentsQuery.data, sid],
  );

  if (subTab === 'overview') {
    const overviewBody = !sid ? (
      <div className="rounded-lg border border-line bg-white px-4 py-8 text-center">
        <p className="text-sm text-ink-muted">No student profile is linked to this appointment.</p>
      </div>
    ) : detailQuery.isLoading ? (
      <div className="space-y-3">
        <div className="h-16 animate-pulse rounded-lg border border-line bg-white" />
        <div className="h-52 animate-pulse rounded-lg border border-line bg-white" />
      </div>
    ) : detailQuery.isError || !detailQuery.data ? (
      <InlineAlert tone="error" role="alert">
        Could not load student profile.{' '}
        <button type="button" onClick={() => void detailQuery.refetch()} className="font-semibold underline">
          Retry
        </button>
      </InlineAlert>
    ) : (
      <CompactStudentOverview detail={detailQuery.data} studentId={sid} requestCount={history.length} />
    );

    return (
      <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-hidden bg-surface-page p-4">
        {appointmentContent ? (
          <div className="max-h-[45%] shrink-0 overflow-y-auto overscroll-contain">{appointmentContent}</div>
        ) : null}
        {overviewBody}
      </div>
    );
  }

  if (!sid) {
    return (
      <div className="flex min-h-0 flex-1 items-center justify-center bg-surface-page p-6">
        <p className="text-sm text-ink-muted">No student profile is linked to this appointment.</p>
      </div>
    );
  }
  if (detailQuery.isLoading) {
    return (
      <div className="min-h-0 flex-1 space-y-3 bg-surface-page p-4">
        <div className="h-16 animate-pulse rounded-lg border border-line bg-white" />
        <div className="h-52 animate-pulse rounded-lg border border-line bg-white" />
      </div>
    );
  }
  if (detailQuery.isError || !detailQuery.data) {
    return (
      <div className="min-h-0 flex-1 bg-surface-page p-4">
        <InlineAlert tone="error" role="alert">
          Could not load student profile.{' '}
          <button type="button" onClick={() => void detailQuery.refetch()} className="font-semibold underline">
            Retry
          </button>
        </InlineAlert>
      </div>
    );
  }

  const detail = detailQuery.data;

  if (subTab === 'transcript') {
    return (
      <div className="flex min-h-0 flex-1 flex-col overflow-hidden bg-surface-page p-4">
        <StudentTranscriptTab transcript={detail.transcript} />
      </div>
    );
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden bg-surface-page p-4">
      <StudentUnifiedHistory
        appointments={appointments}
        requests={history}
        isLoading={appointmentsQuery.isLoading || requestsQuery.isLoading}
        isError={appointmentsQuery.isError && requestsQuery.isError}
        onRetry={() => {
          void appointmentsQuery.refetch();
          void requestsQuery.refetch();
        }}
      />
    </div>
  );
}
