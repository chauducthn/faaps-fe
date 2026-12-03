// Student 360 Profile modal aligned with the unified advisor profile anatomy:
// clean ModalHeader + 3-tab bar (Overview | Transcript | History) + ModalFooter.

import { useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ClockCounterClockwise, GridFour, Scroll } from '@phosphor-icons/react';
import { cn } from '@/shared/lib/utils';
import { Modal } from '@/shared/components/ui/Modal';
import { ModalFooter, ModalHeader, modalButtonClass } from '@/shared/components/ui/ModalParts';
import { appointmentService } from '../../appointment/services/appointmentService';
import { CompactStudentOverview } from '../../appointment/components/action-modal/CompactStudentOverview';
import { StudentUnifiedHistory } from '../../appointment/components/action-modal/StudentUnifiedHistory';
import { advisorService, type AdvisorStudentDetail } from '../services/advisorService';
import StudentTranscriptTab from './student360/StudentTranscriptTab';
import { AcademicStatusPill, initialsOf } from './student360/shared';

type TabKey = 'overview' | 'transcript' | 'history';

const TABS: { key: TabKey; label: string; icon: typeof GridFour }[] = [
  { key: 'overview', label: 'Overview', icon: GridFour },
  { key: 'transcript', label: 'Transcript', icon: Scroll },
  { key: 'history', label: 'History', icon: ClockCounterClockwise },
];

export function Student360Modal({
  detail,
  onClose,
}: {
  detail: AdvisorStudentDetail | null;
  onClose: () => void;
}) {
  const [tab, setTab] = useState<TabKey>('overview');
  const studentId = detail?.profile?.id ?? '';

  useEffect(() => {
    if (studentId) setTab('overview');
  }, [studentId]);

  const requestsQuery = useQuery({
    queryKey: ['advisor', 'advising-requests', { studentId }],
    queryFn: () => advisorService.getAdvisingRequests(),
    enabled: Boolean(studentId),
    staleTime: 1000 * 30,
  });
  const appointmentsQuery = useQuery({
    queryKey: ['advisor', 'appointments', 'all', studentId],
    queryFn: () => appointmentService.getAllAdvisorAppointments(),
    enabled: Boolean(studentId),
    staleTime: 1000 * 30,
  });

  const history = useMemo(
    () => (studentId ? (requestsQuery.data ?? []).filter((r) => r.studentId === studentId) : []),
    [requestsQuery.data, studentId],
  );
  const appointments = useMemo(
    () =>
      studentId
        ? (appointmentsQuery.data ?? [])
            .filter((a) => a.studentId === studentId)
            .sort((a, b) => b.startTime.localeCompare(a.startTime))
        : [],
    [appointmentsQuery.data, studentId],
  );

  const totalHistory = history.length + appointments.length;
  const profile = detail?.profile;
  const subtitle = [
    profile?.majorName || profile?.majorCode,
    profile?.cohort,
    profile?.currentSemester != null ? `Semester ${profile.currentSemester}` : null,
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <Modal open={detail !== null} onClose={onClose} title="Student Profile" className="h-[min(86vh,760px)] max-w-4xl">
      {!detail ? null : (
        <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
          <ModalHeader
            media={
              <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-brand-soft text-sm font-semibold text-brand ring-1 ring-inset ring-brand/20">
                {initialsOf(profile?.fullName ?? '')}
              </span>
            }
            title={
              <span className="flex flex-wrap items-center gap-2">
                <span className="truncate">{profile?.fullName ?? '—'}</span>
                {profile?.studentCode && (
                  <span className="rounded-sm bg-surface-page px-1.5 py-0.5 font-mono text-[11px] font-medium text-ink-secondary ring-1 ring-inset ring-line">
                    {profile.studentCode}
                  </span>
                )}
                <AcademicStatusPill status={profile?.academicStatus ?? null} />
              </span>
            }
            description={subtitle || undefined}
            onClose={onClose}
          />

          <div className="flex shrink-0 items-center justify-between gap-2 border-b border-line bg-white px-5 py-2">
            <div
              role="tablist"
              aria-label="Student profile sections"
              className="inline-flex items-center gap-0.5 rounded-md border border-line bg-surface-page p-0.5"
            >
              {TABS.map((t) => {
                const active = tab === t.key;
                const Icon = t.icon;
                return (
                  <button
                    key={t.key}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setTab(t.key)}
                    className={cn(
                      'inline-flex h-7 items-center gap-1.5 rounded px-2.5 text-xs font-semibold transition-colors',
                      active
                        ? 'bg-white text-ink-primary shadow-2xs ring-1 ring-line'
                        : 'text-ink-muted hover:text-ink-primary',
                    )}
                  >
                    <Icon className={cn('size-3.5', active ? 'text-brand' : 'text-ink-subtle')} aria-hidden />
                    <span>{t.label}</span>
                    {t.key === 'history' && totalHistory > 0 && (
                      <span className="rounded-sm bg-brand-soft px-1 py-0.25 text-[10px] font-semibold tabular-nums text-brand-ink">
                        {totalHistory}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
            {profile?.email && (
              <span className="hidden truncate text-xs text-ink-muted sm:inline">{profile.email}</span>
            )}
          </div>

          <div className="flex min-h-0 flex-1 flex-col overflow-hidden bg-surface-page p-4">
            {tab === 'overview' && (
              <CompactStudentOverview detail={detail} studentId={studentId} requestCount={history.length} />
            )}
            {tab === 'transcript' && <StudentTranscriptTab transcript={detail.transcript} />}
            {tab === 'history' && (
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
            )}
          </div>

          <ModalFooter>
            <button type="button" onClick={onClose} className={modalButtonClass('secondary')}>
              Close
            </button>
          </ModalFooter>
        </div>
      )}
    </Modal>
  );
}
