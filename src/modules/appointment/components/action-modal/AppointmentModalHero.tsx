// Dialog header for the advisor appointment action modal, built on the shared ModalHeader.

import { CalendarBlank, Clock } from '@phosphor-icons/react';
import { ModalHeader } from '@/shared/components/ui/ModalParts';
import { formatIsoDay, formatIsoTime } from '../../../../shared/lib/appointmentDate';
import type { AdvisorAppointment } from '../../types/appointment';
import { BookingStatusBadge } from '../AppointmentBits';
import { initialsOf } from './types';

interface AppointmentModalHeroProps {
  appointment: AdvisorAppointment;
  onClose: () => void;
  closeDisabled?: boolean;
}

export function AppointmentModalHero({ appointment, onClose, closeDisabled }: AppointmentModalHeroProps) {
  const durationMin = Math.max(
    1,
    Math.round((new Date(appointment.endTime).getTime() - new Date(appointment.startTime).getTime()) / 60000),
  );

  return (
    <ModalHeader
      media={
        <span
          className={
            'flex size-10 shrink-0 items-center justify-center rounded-full bg-surface-page ' +
            'text-sm font-semibold text-ink-secondary ring-1 ring-inset ring-line'
          }
        >
          {initialsOf(appointment.studentName)}
        </span>
      }
      title={
        <span className="inline-flex flex-wrap items-center gap-2">
          <span className="truncate">{appointment.studentName}</span>
          {appointment.studentCode ? (
            <span className="font-mono text-xs font-medium text-ink-muted">{appointment.studentCode}</span>
          ) : null}
        </span>
      }
      description={
        <span className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-ink-muted">
          <span className="inline-flex items-center gap-1">
            <CalendarBlank className="size-3.5 text-ink-subtle" aria-hidden />
            {formatIsoDay(appointment.startTime)}
          </span>
          <span className="inline-flex items-center gap-1 tabular-nums">
            <Clock className="size-3.5 text-ink-subtle" aria-hidden />
            {formatIsoTime(appointment.startTime)} – {formatIsoTime(appointment.endTime)} ({durationMin} min)
          </span>
          {appointment.consultationMode ? (
            <span
              className={
                'rounded-sm bg-surface-page px-1.5 py-0.5 text-[11px] font-medium ' +
                'text-ink-secondary ring-1 ring-inset ring-line'
              }
            >
              {appointment.consultationMode}
            </span>
          ) : null}
        </span>
      }
      actions={
        <BookingStatusBadge
          status={appointment.status}
          startTime={appointment.startTime}
          endTime={appointment.endTime}
        />
      }
      onClose={onClose}
      closeDisabled={closeDisabled}
    />
  );
}
