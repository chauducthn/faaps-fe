// Left-column panel showing compact appointment metadata, agenda, advisor note, and summary.

import { CalendarBlank, Clock, User } from '@phosphor-icons/react';
import { formatIsoDay, formatIsoTime, slotDurationMinutes } from '@/shared/lib/appointmentDate';
import { cn } from '@/shared/lib/utils';
import { InlineAlert } from '@/shared/components/ui/InlineAlert';
import {
  studentPaneClass,
  studentPaneHeaderClass,
  studentPaneScrollClass,
} from '@/shared/components/learning/studentStyles';
import { BookingStatusBadge } from '../../appointment/components/AppointmentBits';
import { useStudentAppointmentDetail } from '../../appointment/hooks/queries/useAppointmentQueries';
import type { BookedAppointment } from '../../appointment/types/appointment';
import { AppointmentActivityTimeline } from './AppointmentActivityTimeline';
import { DetailCell, DetailLine, getConsultationFormat, MeetingAccessBlock } from './AppointmentDetailBlocks';
import { NoteBlock } from './AppointmentNoteBlock';

export function AppointmentDetailsSidebar({
  appointmentId,
  appointment,
  className,
  embedded = false,
}: {
  appointmentId: string;
  appointment?: BookedAppointment | null;
  className?: string;
  embedded?: boolean;
}) {
  const detailQuery = useStudentAppointmentDetail(appointmentId);
  const item = detailQuery.data ?? appointment ?? null;

  if (!item && detailQuery.isLoading) {
    return (
      <section className={cn(embedded ? 'space-y-2' : studentPaneClass, className)} aria-hidden>
        {!embedded && (
          <div className={studentPaneHeaderClass}>
            <div className="h-4 w-32 animate-pulse rounded bg-line-soft" />
          </div>
        )}
        <div className={cn('space-y-2', !embedded && 'p-3')}>
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-11 animate-pulse rounded-md bg-line-soft" />
          ))}
        </div>
      </section>
    );
  }

  if (!item) {
    return (
      <section className={cn(!embedded && studentPaneClass, className)}>
        {!embedded && (
          <div className={studentPaneHeaderClass}>
            <h2 className="text-sm font-semibold tracking-tight text-ink-primary">Appointment details</h2>
          </div>
        )}
        <div className={cn(!embedded && 'p-3')}>
          <InlineAlert tone="error" role="alert">
            Unable to load this appointment. Please try again.
          </InlineAlert>
        </div>
      </section>
    );
  }

  const minutes = slotDurationMinutes(item.startTime, item.endTime);
  const format = getConsultationFormat(item.consultationMode);

  // Embedded inside the session pane, the pane header already shows advisor, date, time and format.
  const overview = embedded ? null : (
    <div className="divide-y divide-line overflow-hidden rounded-lg border border-line">
      <DetailCell icon={<User aria-hidden />} label="Advisor" value={item.advisorName} tone="brand" />
      <DetailLine icon={<CalendarBlank aria-hidden />} label="Date" value={formatIsoDay(item.startTime)} />
      <DetailLine
        icon={<Clock aria-hidden />}
        label="Time"
        value={`${formatIsoTime(item.startTime)} – ${formatIsoTime(item.endTime)}`}
        trailing={
          minutes ? (
            <span
              className={cn(
                'shrink-0 rounded-sm bg-white px-1.5 py-0.5 text-[10px] font-semibold',
                'tabular-nums text-ink-muted ring-1 ring-inset ring-line',
              )}
            >
              {minutes}m
            </span>
          ) : null
        }
      />
      <DetailLine icon={<format.Icon aria-hidden />} label="Format" value={format.label} />
    </div>
  );

  const body = (
    <div className={cn(embedded ? 'space-y-4' : cn(studentPaneScrollClass, 'space-y-2.5 p-3'))}>
      {overview}
      <MeetingAccessBlock meetingLink={item.meetingLink} location={item.location} />
      {item.reason && (
        <NoteBlock label="Consultation agenda" content={item.reason} description="What the student wants to discuss." />
      )}
      {item.decisionNote && (
        <NoteBlock label="Advisor note" content={item.decisionNote} description="Left by the advisor on this booking." />
      )}
      {item.consultationSummary && (
        <NoteBlock
          label="Consultation summary"
          content={item.consultationSummary}
          tone="brand"
          description="The advisor's summary of the session."
        />
      )}
      {/* Embedded, the session pane's progress stepper already carries booked/confirmed timestamps. */}
      {!embedded && (
        <AppointmentActivityTimeline
          createdAt={item.createdAt}
          confirmedAt={item.confirmedAt}
          className="border-t border-line-soft pt-2.5"
        />
      )}
    </div>
  );

  if (embedded) return <div className={className}>{body}</div>;

  return (
    <section className={cn(studentPaneClass, className)}>
      <div className={cn(studentPaneHeaderClass, 'flex-wrap gap-2 py-2.5')}>
        <h2 className="text-sm font-semibold tracking-tight text-ink-primary">Appointment details</h2>
        <BookingStatusBadge status={item.status} startTime={item.startTime} endTime={item.endTime} />
      </div>
      {body}
    </section>
  );
}
