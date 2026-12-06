// Advisor appointment action modal: inspect details and accept, reject, cancel,
// complete, mark no-show, or edit the consultation summary.

import { useEffect, useMemo, useState } from 'react';
import {
  ClipboardText,
  ClockCounterClockwise as History,
  GridFour as LayoutGrid,
  Scroll as ScrollText,
  User,
} from '@phosphor-icons/react';
import { Modal } from '../../../shared/components/ui/Modal';
import { ADMIN_TAB_LIST_CLASS, adminTabClass } from '../../management/components/AdminTabBar';
import {
  isMeetLinkRequired,
  useCancelAppointmentMutation,
  useUpdateAppointmentStatusMutation,
} from '../hooks/mutations/useAppointmentMutations';
import { useAdvisorAppointmentDetail } from '../hooks/queries/useAppointmentQueries';
import type { AdvisorAppointment } from '../types/appointment';
import { canEndSessionEarly } from '../utils/sessionEnd';
import { AppointmentModalBody } from './action-modal/AppointmentModalBody';
import { AppointmentModalFooter } from './action-modal/AppointmentModalFooter';
import { AppointmentModalHero } from './action-modal/AppointmentModalHero';
import {
  AppointmentStudentProfilePane,
  type StudentProfileSubTab,
} from './action-modal/AppointmentStudentProfilePane';
import { AdvisorReportRatingForm } from './feedback/AdvisorReportRatingForm';
import {
  APPOINTMENT_RESULT_UPDATE_ENABLED,
  type ActionMode,
  type AppointmentActionModalProps,
} from './action-modal/types';

export function AppointmentActionModal({ appointment, onClose, initialTab = 'profile' }: AppointmentActionModalProps) {
  const [activeTab, setActiveTab] = useState<'profile' | 'report'>(initialTab);
  const [profileTab, setProfileTab] = useState<StudentProfileSubTab>('overview');
  const [mode, setMode] = useState<ActionMode>('idle');
  const [reason, setReason] = useState('');
  const [location, setLocation] = useState('');
  const [meetingLink, setMeetingLink] = useState('');
  const [meetLinkRequired, setMeetLinkRequired] = useState(false);
  const [meetLinkError, setMeetLinkError] = useState<string | null>(null);
  const [touched, setTouched] = useState(false);
  const mutation = useUpdateAppointmentStatusMutation();
  const cancelMutation = useCancelAppointmentMutation();
  const detailQuery = useAdvisorAppointmentDetail(appointment?.id ?? null);

  useEffect(() => {
    if (!appointment) return;
    setActiveTab(initialTab);
    setProfileTab('overview');
    setMode('idle');
    setReason('');
    setLocation('');
    setMeetingLink('');
    setMeetLinkRequired(false);
    setMeetLinkError(null);
    setTouched(false);
  }, [appointment?.id, initialTab]);

  const shown: AdvisorAppointment | null = useMemo(
    () => detailQuery.data ?? appointment,
    [detailQuery.data, appointment],
  );

  useEffect(() => {
    if (!shown) return;
    setLocation(shown.location ?? '');
  }, [shown?.id, shown?.consultationSummary]);

  if (!appointment || !shown) return null;

  const reasonMissing =
    (mode === 'reject' || mode === 'cancel' || mode === 'noShow') && touched && reason.trim().length === 0;

  const resetForm = () => { setMode('idle'); setReason(''); setTouched(false); };
  const enterMode = (nextMode: ActionMode) => {
    setActiveTab('profile');
    setProfileTab('overview');
    setMode(nextMode);
    setTouched(false);
  };

  const runMutation = (body: Parameters<typeof mutation.mutate>[0]['body'], keepOpen = false) => {
    mutation.mutate(
      { id: shown.id, body },
      { onSuccess: () => (keepOpen ? (setMode('idle'), setTouched(false)) : onClose()) },
    );
  };

  const onMeetingLinkChange = (value: string) => {
    setMeetingLink(value);
    setMeetLinkError(null);
  };

  // A MEET appointment needs a link: Google Calendar creates one when the advisor has connected it,
  // otherwise the backend answers 409 MEET_LINK_REQUIRED and the advisor pastes a link by hand.
  const handleAccept = () => {
    setTouched(true);
    const isMeet = shown.consultationMode === 'MEET';
    const link = isMeet ? meetingLink.trim() : '';
    if (isMeet && link && !isHttpsUrl(link)) {
      setMeetLinkError('Enter a valid https:// link, e.g. https://meet.google.com/abc-defg-hij.');
      return;
    }
    if (isMeet && meetLinkRequired && !link) {
      setMeetLinkError('Paste a Google Meet link to confirm this appointment.');
      return;
    }
    mutation.mutate(
      {
        id: shown.id,
        body: { status: 'ACCEPTED', location: location.trim() || undefined, meetingLink: link || undefined },
      },
      {
        onSuccess: onClose,
        onError: (error) => {
          if (isMeetLinkRequired(error)) {
            setMeetLinkRequired(true);
            setMeetLinkError(null);
          }
        },
      },
    );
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

  // A live session can be ended by filing its report (backend: same rule).
  const reportEnabled =
    canEndSessionEarly(shown, Date.now()) ||
    shown.status === 'AWAITING_REPORT' ||
    shown.status === 'COMPLETED' ||
    (shown.status as string) === 'RESOLVED';
  // A tab requested up front (e.g. "End session" asks for the report) never lands on one that is locked.
  const shownTab = activeTab === 'report' && !reportEnabled ? 'profile' : activeTab;
  const tabs = [
    { key: 'profile' as const, label: 'Student Profile', icon: User, disabled: false, title: undefined },
    {
      key: 'report' as const,
      label: 'Report & Rating',
      icon: ClipboardText,
      disabled: !reportEnabled,
      title: reportEnabled ? undefined : 'Available only when completed or resolved',
    },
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
                aria-selected={shownTab === key}
                onClick={() => setActiveTab(key)}
                className={`${adminTabClass(shownTab === key)} disabled:cursor-not-allowed disabled:opacity-45`}
              >
                <Icon className="size-4" aria-hidden />
                {label}
              </button>
            ))}
          </div>

          {shownTab === 'profile' && (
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

        {shownTab === 'report' ? (
          <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-hidden bg-surface-page p-4">
            <AdvisorReportRatingForm appointmentId={shown.id} />
          </div>
        ) : (
          <AppointmentStudentProfilePane
            studentId={shown.studentId}
            subTab={profileTab}
            appointmentContent={
              <AppointmentModalBody
                bare
                appointment={shown}
                mode={mode}
                reason={reason}
                onReasonChange={setReason}
                location={location}
                onLocationChange={setLocation}
                meetingLink={meetingLink}
                onMeetingLinkChange={onMeetingLinkChange}
                meetLinkRequired={meetLinkRequired}
                meetLinkError={meetLinkError}
                onTouch={() => setTouched(true)}
                reasonMissing={reasonMissing}
              />
            }
          />
        )}
        <AppointmentModalFooter
          status={shown.status}
          startTime={shown.startTime}
          endTime={shown.endTime}
          mode={mode}
          isUpdating={mutation.isPending}
          isCancelling={cancelMutation.isPending}
          onBack={resetForm}
          onEnterMode={enterMode}
          onAccept={handleAccept}
          onReject={handleReject}
          onCancel={handleCancel}
          onNoShow={handleNoShow}
          onOpenReport={() => setActiveTab('report')}
        />
      </div>
    </Modal>
  );
}

function isHttpsUrl(value: string) {
  try {
    return new URL(value).protocol === 'https:';
  } catch {
    return false;
  }
}
