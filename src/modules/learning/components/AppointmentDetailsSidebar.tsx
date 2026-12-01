// Left-column panel showing compact appointment metadata, agenda, advisor note, and summary.

import { CalendarBlank, ChatCircle, Clock, MapPin, User, VideoCamera } from '@phosphor-icons/react';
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
import { DetailCell, DetailLine, MeetingAccessBlock, NoteBlock } from './AppointmentDetailBlocks';

export function AppointmentDetailsSidebar({
  appointmentId,
  appointment,
  className,
}: {
  appointmentId: string;
  appointment?: BookedAppointment | null;
  className?: string;
}) {
  const detailQuery = useStudentAppointmentDetail(appointmentId);
  const item = detailQuery.data ?? appointment ?? null;

  if (!item && detailQuery.isLoading) {
    return (
      <section className={cn(studentPaneClass, className)} aria-hidden>
        <div className={studentPaneHeaderClass}>
          <div className="h-4 w-32 animate-pulse rounded bg-line-soft" />
        </div>
        <div className="space-y-2 p-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-11 animate-pulse rounded-md bg-line-soft" />
          ))}
        </div>
      </section>
    );
  }

  if (!item) {
    return (
      <section className={cn(studentPaneClass, className)}>
        <div className={studentPaneHeaderClass}>
          <h2 className="text-sm font-semibold tracking-tight text-ink-primary">Appointment details</h2>
        </div>
        <div className="p-3">
          <InlineAlert tone="error" role="alert">
            Unable to load this appointment. Please try again.
          </InlineAlert>
        </div>
      </section>
    );
  }

  const minutes = slotDurationMinutes(item.startTime, item.endTime);
  const mode = item.consultationMode?.toUpperCase() ?? null;
  const formatLabel = mode === 'OFFLINE' ? 'In person' : mode === 'MEET' ? 'Google Meet' : mode === 'CHAT' ? 'Chat' : '—';
  const FormatIcon = mode === 'OFFLINE' ? MapPin : mode === 'MEET' ? VideoCamera : ChatCircle;

  return (
    <section className={cn(studentPaneClass, className)}>
      <div className={cn(studentPaneHeaderClass, 'flex-wrap gap-2 py-2.5')}>
        <h2 className="text-sm font-semibold tracking-tight text-ink-primary">Appointment details</h2>
        <BookingStatusBadge status={item.status} startTime={item.startTime} endTime={item.endTime} />
      </div>

      <div className={cn(studentPaneScrollClass, 'space-y-2.5 p-3')}>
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
          <DetailLine icon={<FormatIcon aria-hidden />} label="Format" value={formatLabel} />
        </div>

        <MeetingAccessBlock meetingLink={item.meetingLink} location={item.location} />
        {item.reason && <NoteBlock label="Consultation agenda" content={item.reason} />}
        {item.decisionNote && <NoteBlock label="Advisor note" content={item.decisionNote} />}
        {item.consultationSummary && <NoteBlock label="Consultation summary" content={item.consultationSummary} tone="brand" />}
      </div>

      {(item.createdAt || item.confirmedAt) && (
        <div
          className={cn(
            'shrink-0 space-y-0.5 border-t border-line-soft bg-surface-page/50',
            'px-3 py-2 text-[11px] tabular-nums text-ink-subtle',
          )}
        >
          {item.createdAt && (
            <p className="truncate">
              Booked {formatIsoDay(item.createdAt)} · {formatIsoTime(item.createdAt)}
            </p>
          )}
          {item.confirmedAt && (
            <p className="truncate">
              Confirmed {formatIsoDay(item.confirmedAt)} · {formatIsoTime(item.confirmedAt)}
            </p>
          )}
        </div>
      )}
    </section>
  );
}
