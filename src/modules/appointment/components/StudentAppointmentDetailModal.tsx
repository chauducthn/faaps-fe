import { CalendarBlank as CalendarDays, Clock, User, VideoCamera, MapPin } from '@phosphor-icons/react';
import { Modal } from '@/shared/components/ui/Modal';
import { ModalBody, ModalFooter, ModalHeader, modalButtonClass } from '@/shared/components/ui/ModalParts';
import { formatIsoDay, formatIsoTime } from '@/shared/lib/appointmentDate';
import { useStudentAppointmentDetail } from '../hooks/queries/useAppointmentQueries';
import { BookingStatusBadge } from './AppointmentBits';
import { AppointmentChatPanel } from './chat/AppointmentChatPanel';
import { AppointmentRatingForm, StudentAppointmentReport } from './feedback/AppointmentFeedback';

export function StudentAppointmentDetailModal({ id, onClose }: { id: string | null; onClose: () => void }) {
  const { data, isLoading, isError } = useStudentAppointmentDetail(id);
  return (
    <Modal open={!!id} onClose={onClose} title="Appointment details" className="max-w-[540px]">
      <ModalHeader
        title="Appointment details"
        icon={<CalendarDays />}
        tone="brand"
        onClose={onClose}
        children={data ? <div className="mt-2 flex justify-end"><BookingStatusBadge status={data.status} /></div> : undefined}
      />
      <ModalBody className="space-y-4">
        {isLoading && <p className="text-sm text-ink-muted">Loading appointment...</p>}
        {isError && <p className="text-sm text-red-600">Unable to load this appointment.</p>}
        {data && (
          <>
            <Info icon={<User />} label="Advisor" value={data.advisorName} />
            <Info icon={<CalendarDays />} label="Date" value={formatIsoDay(data.startTime)} />
            <Info icon={<Clock />} label="Time" value={`${formatIsoTime(data.startTime)} – ${formatIsoTime(data.endTime)}`} />
            {data.consultationMode && (
              <Info
                icon={data.consultationMode === 'OFFLINE' ? <MapPin /> : <VideoCamera />}
                label="Format"
                value={data.consultationMode === 'OFFLINE' ? 'In person' : data.consultationMode === 'MEET' ? 'Google Meet' : 'Chat'}
              />
            )}
            {data.meetingLink && (
              <a href={data.meetingLink} target="_blank" rel="noreferrer" className="inline-flex h-9 items-center rounded-md bg-brand px-3 text-sm font-semibold text-white hover:bg-brand-hover">
                Join Meet
              </a>
            )}
            {data.location && <Info icon={<MapPin />} label="Location" value={data.location} />}
            {data.consultationMode === 'CHAT' && data.status !== 'PENDING' && (
              <AppointmentChatPanel appointmentId={data.id} role="student"
                readOnly={['COMPLETED', 'NO_SHOW', 'CANCELLED'].includes(data.status)} />
            )}
            <section>
              <p className="text-xs font-semibold text-ink-secondary">Reason</p>
              <p className="mt-1 whitespace-pre-wrap rounded-md bg-surface-page p-3 text-sm text-ink-primary">
                {data.reason}
              </p>
            </section>
            {data.decisionNote && (
              <section>
                <p className="text-xs font-semibold text-ink-secondary">Advisor note</p>
                <p className="mt-1 whitespace-pre-wrap rounded-md bg-surface-page p-3 text-sm text-ink-primary">
                  {data.decisionNote}
                </p>
              </section>
            )}
            {data.consultationSummary && (
              <section>
                <p className="text-xs font-semibold text-ink-secondary">Consultation summary</p>
                <p className="mt-1 whitespace-pre-wrap rounded-md bg-brand-soft/60 p-3 text-sm text-ink-primary">
                  {data.consultationSummary}
                </p>
              </section>
            )}
            {['AWAITING_REPORT', 'COMPLETED'].includes(data.status) && (
              <>
                <StudentAppointmentReport appointmentId={data.id} />
                {new Date(data.endTime).getTime() + 7 * 86400000 >= Date.now() && (
                  <AppointmentRatingForm appointmentId={data.id} role="student" />
                )}
              </>
            )}
          </>
        )}
      </ModalBody>
      <ModalFooter>
        <button type="button" onClick={onClose} className={modalButtonClass('secondary')}>
          Close
        </button>
      </ModalFooter>
    </Modal>
  );
}

function Info({ icon, label, value }: { icon: React.ReactElement; label: string; value: string }) {
  return (
    <div className="flex items-center gap-3 rounded-md bg-surface-page p-3">
      <span className="size-4 text-ink-subtle">{icon}</span>
      <div>
        <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-subtle">{label}</p>
        <p className="text-sm font-semibold text-ink-primary">{value}</p>
      </div>
    </div>
  );
}
