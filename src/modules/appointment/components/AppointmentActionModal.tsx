// Advisor appointment action modal: inspect details and accept, reject, cancel,
// complete, mark no-show, or edit the consultation summary.

import { useEffect, useMemo, useState } from 'react';
import {
  CalendarBlank,
  ClipboardText,
  ClockCounterClockwise as History,
  GridFour as LayoutGrid,
  Scroll as ScrollText,
  User,
} from '@phosphor-icons/react';
import { Modal } from '../../../shared/components/ui/Modal';
import { ModalBody } from '../../../shared/components/ui/ModalParts';
import { ADMIN_TAB_LIST_CLASS, adminTabClass } from '../../management/components/AdminTabBar';
import {
  useCancelAppointmentMutation,
  useUpdateAppointmentStatusMutation,
} from '../hooks/mutations/useAppointmentMutations';
import { useAdvisorAppointmentDetail } from '../hooks/queries/useAppointmentQueries';
import { toast } from 'sonner';
import type { AdvisorAppointment } from '../types/appointment';
import { AppointmentModalBody } from './action-modal/AppointmentModalBody';
import { AppointmentModalFooter } from './action-modal/AppointmentModalFooter';
import { AppointmentModalHero } from './action-modal/AppointmentModalHero';
import {
  AppointmentStudentProfilePane,
  type StudentProfileSubTab,
} from './action-modal/AppointmentStudentProfilePane';
import { AppointmentRatingForm, ConsultationReportForm } from './feedback/AppointmentFeedback';
import {
  APPOINTMENT_RESULT_UPDATE_ENABLED,
  type ActionMode,
  type AppointmentActionModalProps,
} from './action-modal/types';

export function AppointmentActionModal({ appointment, onClose }: AppointmentActionModalProps) {
  const [activeTab, setActiveTab] = useState<'appointment' | 'report' | 'profile'>('appointment');
  const [profileTab, setProfileTab] = useState<StudentProfileSubTab>('overview');
  const [mode, setMode] = useState<ActionMode>('idle');
  const [reason, setReason] = useState('');
  const [summary, setSummary] = useState('');
  const [meetingLink, setMeetingLink] = useState('');
  const [location, setLocation] = useState('');
  const [touched, setTouched] = useState(false);
  const mutation = useUpdateAppointmentStatusMutation();
  const cancelMutation = useCancelAppointmentMutation();
  const detailQuery = useAdvisorAppointmentDetail(appointment?.id ?? null);

  useEffect(() => {
    if (!appointment) return;
    setActiveTab('appointment');
    setProfileTab('overview');
    setMode('idle');
    setReason('');
    setSummary('');
    setMeetingLink('');
    setLocation('');
    setTouched(false);
  }, [appointment?.id]);

  const shown: AdvisorAppointment | null = useMemo(
    () => detailQuery.data ?? appointment,
    [detailQuery.data, appointment],
  );

  useEffect(() => {
    if (!shown) return;
    setSummary(shown.consultationSummary ?? '');
    setMeetingLink(shown.meetingLink ?? '');
    setLocation(shown.location ?? '');
  }, [shown?.id, shown?.consultationSummary]);

  if (!appointment || !shown) return null;

  const reasonMissing =
    (mode === 'reject' || mode === 'cancel' || mode === 'noShow') && touched && reason.trim().length === 0;
  const summaryMissing = (mode === 'complete' || mode === 'editSummary') && touched && summary.trim().length === 0;

  const resetForm = () => { setMode('idle'); setReason(''); setTouched(false); };
  const enterMode = (nextMode: ActionMode) => { setActiveTab('appointment'); setMode(nextMode); setTouched(false); };

  const runMutation = (body: Parameters<typeof mutation.mutate>[0]['body'], keepOpen = false) => {
    mutation.mutate(
      { id: shown.id, body },
      { onSuccess: () => (keepOpen ? (setMode('idle'), setTouched(false)) : onClose()) },
    );
  };

  const handleAccept = () => {
    setTouched(true);
    mutation.mutate({ id: shown.id, body: { status: 'ACCEPTED', meetingLink: meetingLink.trim() || undefined,
      location: location.trim() || undefined } }, {
      onSuccess: onClose,
      onError: () => toast.error('Could not create a Meet link. Connect Google Calendar or paste a link.'),
    });
  };
  const handleReject = () => {
    setTouched(true);
    if (reason.trim().length === 0) return;
    runMutation({ status: 'REJECTED', reason: reason.trim() });
  };

  // Cancellation uses the dedicated PUT /appointments/{id}/cancel endpoint.
  const handleCancel = () => {
    setTouched(true);
    if (reason.trim().length === 0) return;
    cancelMutation.mutate({ id: shown.id, reason: reason.trim() }, { onSuccess: onClose });
  };

  const handleNoShow = () => {
    if (!APPOINTMENT_RESULT_UPDATE_ENABLED) return;
    setTouched(true);
    if (reason.trim().length === 0) return;
    runMutation({ status: 'NO_SHOW', reason: reason.trim() });
  };

  const handleComplete = () => {
    if (!APPOINTMENT_RESULT_UPDATE_ENABLED) return;
    setTouched(true);
    if (summary.trim().length === 0) return;
    runMutation({ status: 'COMPLETED', consultationSummary: summary.trim() });
  };

  const handleSaveSummary = () => {
    if (!APPOINTMENT_RESULT_UPDATE_ENABLED) return;
    setTouched(true);
    if (summary.trim().length === 0) return;
    runMutation({ status: 'COMPLETED', consultationSummary: summary.trim() }, true);
  };

  const reportEnabled = shown.status === 'AWAITING_REPORT' || shown.status === 'COMPLETED';
  const tabs = [
    { key: 'appointment' as const, label: 'Appointment', icon: CalendarBlank, disabled: false, title: undefined },
    {
      key: 'report' as const,
      label: 'Report & Rating',
      icon: ClipboardText,
      disabled: !reportEnabled,
      title: reportEnabled ? undefined : 'Available when awaiting report or completed',
    },
    { key: 'profile' as const, label: 'Student Profile', icon: User, disabled: false, title: undefined },
  ];

  return (
    <Modal open={!!appointment} onClose={onClose} title="Appointment details" className="w-full max-w-5xl">
      <div className="flex h-[min(780px,90vh)] flex-col overflow-hidden">
        <AppointmentModalHero
          appointment={shown}
          onClose={onClose}
          closeDisabled={mutation.isPending || cancelMutation.isPending}
        />

        <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-line bg-white px-6 py-2">
          <div role="tablist" aria-label="Appointment detail sections" className={ADMIN_TAB_LIST_CLASS}>
            {tabs.map(({ key, label, icon: Icon, disabled, title }) => (
              <button
                key={key}
                type="button"
                role="tab"
                disabled={disabled}
                title={title}
                aria-selected={activeTab === key}
                onClick={() => setActiveTab(key)}
                className={`${adminTabClass(activeTab === key)} disabled:cursor-not-allowed disabled:opacity-45`}
              >
                <Icon className="size-4" aria-hidden />
                {label}
              </button>
            ))}
          </div>

          {activeTab === 'profile' && (
            <div role="tablist" aria-label="Student profile sections" className={ADMIN_TAB_LIST_CLASS}>
              {(
                [
                  { key: 'overview', label: 'Overview', icon: LayoutGrid },
                  { key: 'transcript', label: 'Transcript', icon: ScrollText },
                  { key: 'history', label: 'History', icon: History },
                ] as const
              ).map(({ key, label, icon: Icon }) => (
                <button
                  key={key}
                  type="button"
                  role="tab"
                  aria-selected={profileTab === key}
                  onClick={() => setProfileTab(key)}
                  className={adminTabClass(profileTab === key)}
                >
                  <Icon className="size-3.5" aria-hidden />
                  {label}
                </button>
              ))}
            </div>
          )}
        </div>

        {activeTab === 'appointment' ? (
          <AppointmentModalBody
            appointment={shown}
            mode={mode}
            reason={reason}
            onReasonChange={setReason}
            summary={summary}
            onSummaryChange={setSummary}
            meetingLink={meetingLink}
            onMeetingLinkChange={setMeetingLink}
            location={location}
            onLocationChange={setLocation}
            onTouch={() => setTouched(true)}
            reasonMissing={reasonMissing}
            summaryMissing={summaryMissing}
          />
        ) : activeTab === 'report' ? (
          <ModalBody className="bg-surface-page">
            <div className="grid overflow-hidden rounded-lg border border-line bg-white divide-y divide-line-soft lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)] lg:divide-x lg:divide-y-0">
              <div className="p-5">
                <ConsultationReportForm
                  appointmentId={shown.id}
                  consultationMode={shown.consultationMode}
                  bare
                />
              </div>
              <div className="bg-surface-page/50 p-5">
                <AppointmentRatingForm appointmentId={shown.id} role="advisor" bare />
              </div>
            </div>
          </ModalBody>
        ) : (
          <AppointmentStudentProfilePane studentId={shown.studentId} subTab={profileTab} />
        )}
        <AppointmentModalFooter
          status={shown.status}
          endTime={shown.endTime}
          mode={mode}
          isUpdating={mutation.isPending}
          isCancelling={cancelMutation.isPending}
          onClose={onClose}
          onBack={resetForm}
          onEnterMode={enterMode}
          onAccept={handleAccept}
          onReject={handleReject}
          onCancel={handleCancel}
          onNoShow={handleNoShow}
          onComplete={handleComplete}
          onSaveSummary={handleSaveSummary}
        />
      </div>
    </Modal>
  );
}
